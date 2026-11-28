/**
 * Admin service checks on a real Postgres engine (PGlite).   npm run test:admin
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { drizzle } from 'drizzle-orm/pglite';
import * as schema from '../src/db/schema';
import { getCourseBySlug, getSettings, listPathwaysWithCourses, type Db } from '../src/lib/learning-hub-queries';
import * as svc from '../src/lib/learning-hub-admin-service';

let passed = 0;
async function check(name: string, fn: () => Promise<void>) {
  try { await fn(); passed++; console.log(`  ok   ${name}`); }
  catch (e) { console.error(`  FAIL ${name}\n       ${(e as Error).message}`); process.exitCode = 1; }
}
const bad = (p: Promise<unknown>, type: new (...a: never[]) => Error, msg?: RegExp) =>
  assert.rejects(p, (e: Error) => e instanceof type && (!msg || msg.test(e.message)));

async function main() {
  const pg = new PGlite();
  const dir = path.join(process.cwd(), 'db', 'migrations');
  for (const f of fs.readdirSync(dir).filter((f) => f.endsWith('.sql')).sort()) await pg.exec(fs.readFileSync(path.join(dir, f), 'utf8'));
  const db = drizzle(pg, { schema }) as unknown as Db;
  const firstPathway = async () => (await listPathwaysWithCourses(db, { publishedOnly: false }))[0];

  console.log('Pathways');
  let pid = '';
  await check('create a pathway (slug from title, hidden by default, goes last)', async () => {
    const p = await svc.createPathway(db, { title: '  Field Research Basics ', description: 'x' });
    pid = p.id;
    assert.equal(p.slug, 'field-research-basics'); assert.equal(p.published, false); assert.equal(p.title, 'Field Research Basics');
    const all = await listPathwaysWithCourses(db, { publishedOnly: false });
    assert.equal(all[all.length - 1].id, p.id);
  });
  await check('duplicate pathway slug -> conflict', () => bad(svc.createPathway(db, { title: 'Field Research Basics' }), svc.ConflictError));
  await check('empty / wrong-type title -> validation', async () => {
    await bad(svc.createPathway(db, { title: '   ' }), svc.ValidationError, /required/);
    await bad(svc.createPathway(db, { title: 5 }), svc.ValidationError);
    await bad(svc.createPathway(db, null), svc.ValidationError);
    await bad(svc.createPathway(db, { title: 'a'.repeat(121) }), svc.ValidationError, /too long/);
  });
  await check('update pathway; empty patch and unknown id rejected', async () => {
    const p = await svc.updatePathway(db, pid, { title: 'Field Research', published: true });
    assert.equal(p.title, 'Field Research'); assert.equal(p.published, true);
    await bad(svc.updatePathway(db, pid, {}), svc.ValidationError);
    await bad(svc.updatePathway(db, '00000000-0000-0000-0000-000000000000', { title: 'x' }), svc.NotFoundError);
  });
  await check('delete an empty pathway; one with courses is refused', async () => {
    await svc.deletePathway(db, pid);
    await bad(svc.deletePathway(db, pid), svc.NotFoundError);
    await bad(svc.deletePathway(db, (await firstPathway()).id), svc.ConflictError, /courses/);
  });

  console.log('Courses');
  const home = (await firstPathway()).id;
  let cid = '';
  await check('create a course: draft, fees default, slug made', async () => {
    const c = await svc.createCourse(db, { title: 'Power Query Intro', pathwayId: home, summary: 'Clean data fast', learningOutcomes: ['Load data', '  ', 'Merge tables'] });
    cid = c.id;
    assert.equal(c.status, 'draft'); assert.equal(c.slug, 'power-query-intro'); assert.equal(c.feeKsh, null);
    assert.deepEqual(c.learningOutcomes, ['Load data', 'Merge tables']);
  });
  await check('bad pathway, duplicate slug, bad fee rejected', async () => {
    await bad(svc.createCourse(db, { title: 'Z', pathwayId: '00000000-0000-0000-0000-000000000000' }), svc.ValidationError, /pathway/);
    await bad(svc.createCourse(db, { title: 'Z', pathwayId: 'not-a-uuid' }), svc.ValidationError, /pathway/);
    await bad(svc.createCourse(db, { title: 'Power Query Intro', pathwayId: home }), svc.ConflictError);
    await bad(svc.updateCourse(db, cid, { feeKsh: -5 }), svc.ValidationError);
    await bad(svc.updateCourse(db, cid, { feeKsh: 12.5 }), svc.ValidationError);
    await bad(svc.updateCourse(db, cid, { feeKsh: 'abc' }), svc.ValidationError);
    await bad(svc.updateCourse(db, cid, { status: 'live' }), svc.ValidationError);
    await bad(svc.updateCourse(db, cid, { enrolmentOpen: 'yes' }), svc.ValidationError);
  });
  await check('cannot publish an empty course, or open enrolment on an unpublished one', async () => {
    const e = await svc.createCourse(db, { title: 'Empty one', pathwayId: home });
    await bad(svc.updateCourse(db, e.id, { status: 'published' }), svc.ValidationError, /summary/);
    await bad(svc.updateCourse(db, cid, { enrolmentOpen: true }), svc.ValidationError, /Publish/);
  });
  await check('publish makes it public; unpublish hides it; archived hidden', async () => {
    await svc.updateCourse(db, cid, { status: 'published', enrolmentOpen: true });
    assert.ok(await getCourseBySlug(db, 'power-query-intro', { publishedOnly: true }));
    await svc.updateCourse(db, cid, { status: 'draft', enrolmentOpen: false });
    assert.equal(await getCourseBySlug(db, 'power-query-intro', { publishedOnly: true }), null);
    await svc.updateCourse(db, cid, { status: 'archived' });
    assert.equal(await getCourseBySlug(db, 'power-query-intro', { publishedOnly: true }), null);
  });
  await check('per-course fee override and reset to default (null)', async () => {
    let c = await svc.updateCourse(db, cid, { feeKsh: '750', individualSessionFeeKsh: 300 });
    assert.equal(c.feeKsh, 750); assert.equal(c.individualSessionFeeKsh, 300);
    c = await svc.updateCourse(db, cid, { feeKsh: null, individualSessionFeeKsh: '' });
    assert.equal(c.feeKsh, null); assert.equal(c.individualSessionFeeKsh, null);
  });
  await check('control characters are stripped from text', async () => {
    const c = await svc.updateCourse(db, cid, { summary: 'ok\u0000\u0007 text' });
    assert.equal(c.summary, 'ok text');
  });
  await check('script-like text is stored as plain text, untouched (escaped on render)', async () => {
    const c = await svc.updateCourse(db, cid, { audience: '<script>alert(1)</script>' });
    assert.equal(c.audience, '<script>alert(1)</script>');
  });
  await check('delete a course', async () => {
    await svc.deleteCourse(db, cid);
    await bad(svc.deleteCourse(db, cid), svc.NotFoundError);
    await bad(svc.deleteCourse(db, 'abc'), svc.NotFoundError);
    await bad(svc.updatePathway(db, 'abc', { title: 'x' }), svc.NotFoundError);
  });

  console.log('Ordering');
  await check('reorder pathways and courses', async () => {
    const all = await listPathwaysWithCourses(db, { publishedOnly: false });
    const ids = all.map((p) => p.id).reverse();
    await svc.reorder(db, 'pathways', ids);
    assert.deepEqual((await listPathwaysWithCourses(db, { publishedOnly: false })).map((p) => p.id), ids);
    const cids = all[0].courses.map((c) => c.id).reverse();
    await svc.reorder(db, 'courses', cids);
    assert.deepEqual((await listPathwaysWithCourses(db, { publishedOnly: false })).find((p) => p.id === all[0].id)!.courses.map((c) => c.id), cids);
  });
  await check('reorder rejects duplicates, unknown ids, empty and non-list', async () => {
    const id = (await firstPathway()).id;
    await bad(svc.reorder(db, 'pathways', [id, id]), svc.ValidationError);
    await bad(svc.reorder(db, 'pathways', [id, '00000000-0000-0000-0000-000000000000']), svc.ValidationError);
    await bad(svc.reorder(db, 'pathways', []), svc.ValidationError);
    await bad(svc.reorder(db, 'pathways', 'x'), svc.ValidationError);
  });

  console.log('Settings');
  await check('save default fees and read them back', async () => {
    await svc.saveSettings(db, { fees: { completeCourse: 600, individualSession: '400' } });
    const s = await getSettings(db);
    assert.equal(s.fees.completeCourse, 600); assert.equal(s.fees.individualSession, 400);
  });
  await check('save consultation options (sorted) and reject bad ones', async () => {
    await svc.saveSettings(db, { consultationOptions: [{ minutes: 60, fee: 150 }, { minutes: 30, fee: 100 }, { minutes: 15, fee: 50 }] });
    assert.deepEqual((await getSettings(db)).consultationOptions.map((o) => o.minutes), [15, 30, 60]);
    await bad(svc.saveSettings(db, { consultationOptions: [{ minutes: 30, fee: 1 }, { minutes: 30, fee: 2 }] }), svc.ValidationError, /once/);
    await bad(svc.saveSettings(db, { consultationOptions: [{ minutes: 7, fee: 1 }] }), svc.ValidationError);
    await bad(svc.saveSettings(db, { consultationOptions: [{ minutes: 30, fee: -1 }] }), svc.ValidationError);
  });
  await check('save payment details; spaces removed from the number; bad numbers rejected', async () => {
    await svc.saveSettings(db, { payment: { method: 'Pochi la Biashara', number: '0793 706 054', instructions: 'Send then enter the code.' } });
    assert.equal((await getSettings(db)).payment.number, '0793706054');
    await bad(svc.saveSettings(db, { payment: { method: 'Pochi', number: 'call me' } }), svc.ValidationError);
    await bad(svc.saveSettings(db, { payment: { method: '', number: '' } }), svc.ValidationError);
  });
  await check('a failed save changes nothing; empty save rejected', async () => {
    const before = JSON.stringify(await getSettings(db));
    await bad(svc.saveSettings(db, { fees: { completeCourse: -1, individualSession: 1 } }), svc.ValidationError);
    assert.equal(JSON.stringify(await getSettings(db)), before);
    await bad(svc.saveSettings(db, {}), svc.ValidationError);
  });

  console.log(`\n${passed} checks passed${process.exitCode ? ', some FAILED' : ''}`);
  await pg.close();
}
main();
