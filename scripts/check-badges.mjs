// Usage:
//   node scripts/check-badges.mjs                 offline lint of src/data/morelinks.ts
//   node scripts/check-badges.mjs --live          also checks the live site + each directory's listing page
//   node scripts/check-badges.mjs --live --site=https://tiktokio.cam/badges/
// Needs Node 22+ (imports the .ts data file directly).
import { featuredLinks } from '../src/data/morelinks.ts';
import { describeAll } from '../src/data/badge-utils.ts';

const live = process.argv.includes('--live');
const site = (process.argv.find((a) => a.startsWith('--site=')) || '--site=https://tiktokio.cam/').slice(7);
const badges = describeAll(featuredLinks);
const UA = { 'user-agent': 'Mozilla/5.0 (compatible; badge-check/1.0)' };
const get = async (url, init = {}) => fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(15000), headers: UA, ...init });

let siteHtml = '';
if (live) {
	try { siteHtml = await (await get(site)).text(); } catch (e) { console.log(`! could not fetch ${site}: ${e.message}`); }
}
let bad = 0;
for (const b of badges) {
	const problems = [...b.issues];
	if (live) {
		if (siteHtml && !siteHtml.includes(b.href.replace(/&/g, '&amp;')) && !siteHtml.includes(b.href)) problems.push('href NOT found in live page HTML');
		try {
			const r = await get(b.img, { method: 'GET' });
			if (!r.ok) problems.push(`badge image returns HTTP ${r.status}`);
			else if (!/image/i.test(r.headers.get('content-type') || '')) problems.push(`badge image content-type is ${r.headers.get('content-type')}`);
		} catch (e) { problems.push(`badge image unreachable (${e.message})`); }
		try {
			const r = await get(b.href);
			const t = await r.text();
			if (!r.ok) problems.push(`listing page returns HTTP ${r.status}`);
			else if (!/tiktokio\.cam/i.test(t)) problems.push('listing page does not mention tiktokio.cam (directory listing may be unapproved or point to another site)');
		} catch (e) { problems.push(`listing page unreachable (${e.message})`); }
	}
	if (problems.length) { bad++; console.log(`\n[${b.index + 1}] ${b.name} (${b.host})`); problems.forEach((p) => console.log(`   - ${p}`)); }
}
console.log(`\n${badges.length} badges checked, ${bad} with problems${live ? '' : ' (offline lint; add --live for network checks)'}.`);
process.exit(bad ? 1 : 0);
