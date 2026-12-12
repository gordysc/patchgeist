import type { APIContext } from 'astro';
import { byProject, projects, routeParams, displayDate } from '../../../feed';
export function getStaticPaths() {
  return projects.map((project) => ({ params: routeParams(project.repo), props: { id: project.id } }));
}
export function GET({ props }: APIContext) {
  const date = byProject[props.id]?.[0]?.date;
  const value = date ? displayDate(date, 'medium') : 'Changelog';
  const label = 'Patchgeist · ' + value;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="203" height="24" viewBox="0 0 203 24" role="img" aria-label="${label}">
 <title>${label}</title><clipPath id="box"><rect width="203" height="24" rx="5"/></clipPath>
 <g clip-path="url(#box)"><path fill="#282339" d="M0 0h203v24H0z"/><path fill="#6940d7" d="M104 0h99v24h-99z"/></g>
 <g transform="translate(7 4)" shape-rendering="crispEdges">
 <path fill="#efeaff" d="M0 15V5h1V3h2V1h2V0h6v1h2v2h2v2h1v10h-3v-2h-2v2H5v-2H3v2z"/>
 <path fill="#392366" d="M4 6h2v4H4zm6 0h2v4h-2z"/>
 </g><g fill="white" font-size="12" font-family="Verdana,DejaVu Sans,sans-serif" text-anchor="middle">
 <text x="63" y="16" font-weight="bold" textLength="71" lengthAdjust="spacingAndGlyphs">Patchgeist</text>
 <text x="153" y="16">${value}</text></g></svg>`;
  return new Response(svg, { headers: { 'Content-Type': 'image/svg+xml' } });
}
