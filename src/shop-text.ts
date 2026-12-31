import type {ShopFile} from './answers.js';

/** What agents read about the tool. The public plugin and the private test entry both take it from here, so what is tested is what is published. */
export const GUIDE_DESCRIPTION="Before you visit a webshop, get its shop file: how to find products there, which tool actually reads its pages, what its rules allow, and the traps on its pages. Give the shop's domain, for example shop.example. Optionally list the tools you have (browser, page fetch, web search); the answer is then cut down to the routes those tools can use. Load one page at a time and stop once a listed route has answered your question. If your browser tool lets you set a timeout, keep it short (about 5 seconds) for clicks and typing: a covered button otherwise waits a long time. Answers unknown_shop when there is no file for that shop.";
export const TOOLS_DESCRIPTION='Optional. The tools you can use, in your own words, for example browser, page fetch, web search.';

/** A short shop file as the plain text an agent reads: one line per entry, empty sections left out. */
export function renderShopFile({shop,search,read={},notes={}}:ShopFile):string{
 const routes=search.map(({route,tool,how})=>`  ${route}${tool?` (${tool})`:''}: ${how}`);
 const reads=Object.entries(read).map(([tool,how])=>`  ${tool}: ${how}`);
 return [
  shop,
  ...(routes.length?['search',...routes]:[]),
  ...(reads.length?['read',...reads]:[]),
  ...Object.entries(notes).map(([label,how])=>`${label}: ${how}`),
 ].join('\n');
}

/** The file with, when the service did not know some tool names, one first line about that. */
export const renderForTools=(file:ShopFile,unrecognised:readonly string[]=[]):string=>
 `${unrecognised.length?`tools not recognised: ${unrecognised.join(', ')}. this is the full file, for every tool\n`:''}${renderShopFile(file)}`;

/** The whole answer to one question: the shop file, the day it was checked and where the terms are. */
export const shopAnswerText=(file:ShopFile,checked:string,terms:string,unrecognised?:readonly string[]):string=>
 `${renderForTools(file,unrecognised)}\nchecked: ${checked}\nterms: ${terms}`;
