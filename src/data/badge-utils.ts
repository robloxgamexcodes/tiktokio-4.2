// Helpers shared by the /badges/ verification page and scripts/check-badges.mjs.
// They only READ the badge snippets in morelinks.ts; the snippets themselves are never modified.

export type BadgeInfo = {
	index: number;
	name: string;
	host: string;
	href: string;
	img: string;
	rel: string;
	html: string;
	issues: string[];
};

const attr = (tag: string, name: string) => {
	const m = tag.match(new RegExp(`\\b${name}\\s*=\\s*("([^"]*)"|'([^']*)')`, 'i'));
	return (m?.[2] ?? m?.[3] ?? '').trim();
};
const decode = (s: string) =>
	s.replace(/&#0*(\d+);/g, (_, n) => String.fromCharCode(Number(n))).replace(/&amp;/g, '&');

export function describeBadge(html: string, index: number): BadgeInfo {
	const a = html.match(/<a\b[^>]*>/i)?.[0] ?? '';
	const img = html.match(/<img\b[^>]*>/i)?.[0] ?? '';
	const href = decode(attr(a, 'href'));
	const rel = attr(a, 'rel');
	const src = decode(attr(img, 'src'));
	const alt = decode(attr(img, 'alt'));
	let host = '';
	try { host = new URL(href).hostname.replace(/^www\./, ''); } catch { /* invalid */ }

	const issues: string[] = [];
	if (!href) issues.push('No <a href> found');
	if (!src) issues.push('No <img src> found');
	if (/nofollow|sponsored|ugc/i.test(rel)) issues.push(`rel="${rel}" - most directories require a plain/dofollow link`);
	if (/musical+y?down/i.test(html)) issues.push('Snippet mentions musicaldown - looks copied from another site, check it is YOUR listing');
	if (/5-letter-word-finder/i.test(href)) issues.push('Listing URL is for "5-letter-word-finder", not tiktokio');
	return { index, name: alt || host || `Badge ${index + 1}`, host, href, img: src, rel, html, issues };
}

export const describeAll = (items: { html: string }[]) => items.map((f, i) => describeBadge(f.html, i));
