import type{APIRoute} from 'astro';
export const GET:APIRoute=()=>new Response('User-agent: *\nAllow: /\n\nUser-agent: GPTBot\nDisallow: /\n\nUser-agent: ClaudeBot\nDisallow: /\n\nSitemap: https://makhex.com/sitemap-index.xml\n',{headers:{'Content-Type':'text/plain; charset=utf-8'}});
