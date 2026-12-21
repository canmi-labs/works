/**
 * What the `reader` record holds of design's components told to CSS before the first frame, until
 * a part marks itself `data-settled`: a section's or a fold's flag as `--kept`, `--shut` and
 * `--shut-turn` on its `data-kept`, and a table's kept order as its rows' `order` and `--sorted`
 * on its sorting head. An app puts it in its head. spec/design/components.md, "State before the
 * first frame".
 */

/**
 * The script reading the record kept in `localStorage` under `key`, as the app's `reader` is, and
 * writing a rule for its true flags, one for its false and one per kept order; a key's quotes and
 * backslashes are dropped and an order is read only as letters, so nothing kept closes a selector.
 */
export function earlyScript(key: string): string {
	return (
		'(function(){try{var s=JSON.parse(localStorage.getItem(' +
		JSON.stringify(key) +
		')||"{}"),r=[],f=[],o="",q,m;for(var k in s){if(s[k]===true||s[k]===false){' +
		'q=\'[data-kept="\'+k.replace(/["\\\\]/g,"")+\'"]:not([data-settled])\';(s[k]?r:f).push(q)}' +
		'else if((m=/^sort\\.([a-z][a-z0-9-]*)$/.exec(k))&&typeof s[k]=="string"&&(q=/^([a-z][a-z0-9-]*)\\.(up|down)$/.exec(s[k])))' +
		'o+=\'[data-table="\'+m[1]+\'"]:not([data-settled]) [data-row]{order:var(--\'+(q[2]=="down"?"d":"o")+"-"+q[1]+")}"' +
		'+\'[data-table="\'+m[1]+\'"]:not([data-settled]) [data-sorts~="\'+q[1]+\'"]{--sorted: ;--sorted-\'+q[2]+": ;}"}' +
		'var t=o;if(r.length)t+=r.join(",")+"{--kept: ;}";' +
		'if(f.length)t+=f.join(",")+"{--shut:none;--shut-turn:none;}";' +
		'if(t){var e=document.createElement("style");e.textContent=t;document.head.appendChild(e)}' +
		'}catch(e){}})()'
	);
}
