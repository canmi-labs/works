/**
 * What the `reader` record holds of design's components told to CSS before the first frame, until
 * a part marks itself `data-settled`: a section's or a fold's flag as `--kept`, `--shut` and
 * `--shut-turn` on its `data-kept`, a table's kept order as its rows' `order` and `--sorted` on its
 * sorting head, and its kept chosen rows as `--chosen` and `--acting`. An app puts it in its head.
 * spec/design/components.md, "State before the first frame".
 */

/**
 * A table's kept chosen rows, `chosen.{table}` a list of row keys, marking each row `--chosen`, its
 * table `--acting` with their count as `--chosen-count`, and a box choosing them all `--chosen-all`
 * where they are all its `data-choosable` and `--chosen-some` where they are not; a chosen row
 * holding a `data-chosen-mark` marks it `--chosen-marked`, and one marked `off` `--chosen-off` with
 * `--chosen-on` as `none`.
 */
const CHOSEN = [
	String.raw`;else if((m=/^chosen\.([A-Za-z0-9][A-Za-z0-9._-]*)$/.exec(k))&&Array.isArray(s[k`,
	String.raw`])){c=[];for(i=0;i<s[k].length&&c.length<1000;i++)if(typeof s[k][i]=="string"&&/`,
	String.raw`^[A-Za-z0-9_-]{1,64}$/.test(s[k][i]))c.push(s[k][i]);if(c.length){q='[data-chose`,
	String.raw`n="'+m[1]+'"]:not([data-settled])';j=':has(:is('+c.map(function(x){return '[data`,
	String.raw`-row="'+x+'"]'}).join(",")+') [data-chosen-mark';o+=q+'{--acting: ;--chosen-coun`,
	String.raw`t:"'+c.length+'";--chosen-digits:none;}'+q+' [data-choosable="'+c.length+'"]{--c`,
	String.raw`hosen-all: ;}'+q+' [data-choosable]:not([data-choosable="'+c.length+'"]){--chose`,
	String.raw`n-some: ;}'+c.map(function(x){return q+' [data-row="'+x+'"]'}).join(",")+"{--cho`,
	String.raw`sen: ;}"+q+j+']){--chosen-marked: ;}'+q+j+'="off"]){--chosen-off: ;--chosen-on:n`,
	String.raw`one;}'}}`,
].join('');

/**
 * The appender every early part writes through, into one `<style id="early">` made where missing.
 * spec/design/components.md, "State before the first frame".
 */
export const EARLY_STYLE =
	'var earlyStyle=function(t){var e=document.getElementById("early");if(!e){e=document.createElement("style");' +
	'e.id="early";document.head.appendChild(e)}e.append(t)};';

/** A call writing the rule text `expression` evaluates to through `EARLY_STYLE`'s appender. */
export const writeEarly = (expression: string): string => `earlyStyle(${expression})`;

/**
 * The script reading the `reader` record kept in `localStorage` under `key` and writing its flags'
 * and orders' rules through the appender it declares, so nothing kept closes a selector.
 */
export function earlyScript(key: string): string {
	return (
		EARLY_STYLE +
		'(function(){try{var s=JSON.parse(localStorage.getItem(' +
		JSON.stringify(key) +
		')||"{}"),r=[],f=[],o="",q,m,c,i,j;for(var k in s){if(s[k]===true||s[k]===false){' +
		'q=\'[data-kept="\'+k.replace(/["\\\\]/g,"")+\'"]:not([data-settled])\';(s[k]?r:f).push(q)}' +
		'else if((m=/^sort\\.([a-z][a-z0-9-]*)$/.exec(k))&&typeof s[k]=="string"&&(q=/^([a-z][a-z0-9-]*)\\.(up|down)$/.exec(s[k])))' +
		'o+=\'[data-table="\'+m[1]+\'"]:not([data-settled]) [data-row]{order:var(--\'+(q[2]=="down"?"d":"o")+"-"+q[1]+")}"' +
		'+\'[data-table="\'+m[1]+\'"]:not([data-settled]) [data-sorts~="\'+q[1]+\'"]{--sorted: ;--sorted-\'+q[2]+": ;}"' +
		CHOSEN +
		'}' +
		'var t=o;if(r.length)t+=r.join(",")+"{--kept: ;}";' +
		'if(f.length)t+=f.join(",")+"{--shut:none;--shut-turn:none;}";' +
		'if(t)' +
		writeEarly('t') +
		'}catch(e){}})()'
	);
}
