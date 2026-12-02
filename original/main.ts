// Impostor showcase: orbit camera around the impostor, composition shifted into the scene area,
// a control bar on top, the Internals panels under the scene (/Internals) and the article overlay
// (right third on wide screens, bottom sheet on portrait).
const { OrbitControls } = require("three/addons/controls/OrbitControls.js");

                                                                          
                     
              
                
                                  
                            
                      
  
                                  

const data = require("/Impostor/impostorData.json")                ;
const shader = require("/Impostor/ImpostorStrips")               ;
// same impostor with depth parallax correction (TreeImpostorParallax); the Parallax toggle picks one
const shaderParallax = require("/Impostor/ImpostorStripsParallax")               ;
const articleSource = require("/Article/tutorial_v3.txt")          ;
// live panels under the scene: what the shader does for the current camera, step by step (/Internals)
                        
                 
                   
                      
                    
                     
                                       
                          
                              
  
const internalsModule = require("/Internals/internals.ts")                   ;

const { div, button } = van.tags;

// ---------------------------------------------------------------------------------------------
// state
const playing = van.state(true);
const strips = van.state(true);
const wire = van.state(true);
const blend = van.state(true);
const parallax = van.state(true);
const meshRef = van.state(false);
// portrait: the article sheet is short by default and can be opened higher
const sheetOpen = van.state(false);

// ---------------------------------------------------------------------------------------------
// layout: wide screens keep the scene in the left 2/3, portrait screens above the article sheet
// (short by default, opened higher with its handle). SCENE_TOP_SHARE is the scene height the portrait
// fov was tuned for.
const PORTRAIT_QUERY = "(max-aspect-ratio: 1/1), (max-width: 720px)";
const portraitMedia = window.matchMedia(PORTRAIT_QUERY);
const SCENE_TOP_SHARE = 0.58;

const camera = world.ctx.camera                           ;
const canvas = world.ctx.renderer.domElement                     ;
// orbit target at the middle of the tree height, so it sits centered between the bar and the panels
const target = new THREE.Vector3(data.center[0], 3.4, data.center[2]);

let lastKey = "";

// The scene area is not centered in the canvas, so the projection is shifted with setViewOffset:
// the camera renders a window of a larger virtual image whose center (the principal point) lands
// in the middle of the free part of the scene area, between the control bar and the Internals panels.
// aspect must be the aspect of that virtual image.
function applyLayout()       {
	const w = canvas.clientWidth;
	const h = canvas.clientHeight;
	if (w === 0 || h === 0) return;
	const portrait = portraitMedia.matches;
	// scene area: the whole height on wide screens, above the article sheet on portrait
	const areaH = portrait ? Math.max(article.offsetTop, h * 0.2) : h;
	const top = Math.min(controlsBar.offsetTop + controlsBar.offsetHeight, areaH * 0.3);
	const strip = internals.element;
	const bottom = strip.offsetHeight > 0 ? Math.min(Math.max(areaH - strip.offsetTop, 0), areaH * 0.45) : 0;
	const freeH = Math.max(areaH - top - bottom, areaH * 0.25);
	const py = top + freeH / 2; // principal point, px from the top of the canvas
	const fullW = portrait ? w : (w * 4) / 3;
	const fullH = 2 * Math.max(py, h - py);
	const key = `${w}x${h}:${portrait}:${areaH}:${top}:${bottom}`;
	if (key === lastKey && Math.abs(camera.aspect - fullW / fullH) < 1e-6) return;
	lastKey = key;
	const offX = portrait ? 0 : w / 3;
	const offY = fullH / 2 - py;
	// vertical fov the whole scene area had before the bars: 36 deg (46 on portrait, for a scene of
	// SCENE_TOP_SHARE of the height), widened on narrow screens so the horizontal fov stays >= 30 deg
	// (40 on portrait). The free area now spans that angle, so the tree fits whatever space is left.
	const areaFullH = portrait ? h * (1 + 2 * (0.5 - SCENE_TOP_SHARE / 2)) : h;
	const minHalfH = Math.tan(THREE.MathUtils.degToRad(portrait ? 20 : 15));
	const baseFov = Math.max(portrait ? 46 : 36, THREE.MathUtils.radToDeg(2 * Math.atan(minHalfH / (fullW / areaFullH))));
	const tanHalf = Math.tan(THREE.MathUtils.degToRad(baseFov / 2)) * ((portrait ? SCENE_TOP_SHARE * h : h) / areaFullH) * (fullH / freeH);
	camera.fov = THREE.MathUtils.radToDeg(2 * Math.atan(tanHalf));
	camera.aspect = fullW / fullH;
	camera.setViewOffset(fullW, fullH, offX, offY, w, h);
	camera.updateProjectionMatrix();
}

// ---------------------------------------------------------------------------------------------
// orbit camera: rotate + zoom, no pan; dragging pauses the auto orbit, zooming does not
// start at the lowest angle the orbit allows: from there the change between frames reads best
const MAX_POLAR = Math.PI / 2 - 0.04;
camera.position
	.copy(target)
	.add(new THREE.Vector3().setFromSpherical(new THREE.Spherical(Math.hypot(4.5, 2.6, 15.5), MAX_POLAR, Math.atan2(4.5, 15.5))));
const orbit = new OrbitControls(camera, canvas);
orbit.target.copy(target);
orbit.enablePan = false;
orbit.enableDamping = true;
orbit.dampingFactor = 0.08;
orbit.rotateSpeed = 0.55;
orbit.zoomSpeed = 0.8;
orbit.minDistance = 6.5;
orbit.maxDistance = 38;
orbit.minPolarAngle = 0.08;
orbit.maxPolarAngle = MAX_POLAR;
orbit.autoRotate = true;
orbit.autoRotateSpeed = 1.1;
orbit.update();

// A single pointer that moves more than 4 px is a rotation: pause the auto orbit.
// Wheel and two-finger pinch only dolly and leave it running.
const pointers = new Map                                  ();
canvas.addEventListener("pointerdown", (e              ) => {
	pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
});
canvas.addEventListener("pointermove", (e              ) => {
	const start = pointers.get(e.pointerId);
	if (!start || pointers.size !== 1) return;
	if (Math.hypot(e.clientX - start.x, e.clientY - start.y) > 4) playing.val = false;
});
const releasePointer = (e              )       => {
	pointers.delete(e.pointerId);
};
canvas.addEventListener("pointerup", releasePointer);
canvas.addEventListener("pointercancel", releasePointer);
window.addEventListener("keydown", (e               ) => {
	if (e.code === "Space") {
		e.preventDefault();
		playing.val = !playing.val;
	}
});

van.derive(() => {
	orbit.autoRotate = playing.val;
});

// ---------------------------------------------------------------------------------------------
// scene objects and toggles
let impostorObj                            ;
let parallaxObj                            ;
let wireObj                            ;
let realObj                            ;
let realTriangles = 0;

function applyVisibility()       {
	if (impostorObj) impostorObj.visible = !meshRef.val && !parallax.val;
	if (parallaxObj) parallaxObj.visible = !meshRef.val && parallax.val;
	if (wireObj) wireObj.visible = !meshRef.val && wire.val;
	if (realObj) realObj.visible = meshRef.val;
}

world.events.on("scene-ready", () => {
	const scene = world.ctx.scene;
	impostorObj = scene.getObjectByName("TreeImpostor");
	parallaxObj = scene.getObjectByName("TreeImpostorParallax");
	wireObj = scene.getObjectByName("TreeImpostorWire");
	realObj = scene.getObjectByName("TreeReal");
	realObj?.traverse((child                ) => {
		const mesh = child              ;
		if (!mesh.isMesh) return;
		mesh.castShadow = true;
		const g = mesh.geometry                        ;
		realTriangles += (g.index ? g.index.count : g.attributes.position.count) / 3;
	});
	applyVisibility();
});

van.derive(() => {
	const v = strips.val ? 1 : 0;
	shader.setUniformValue("cutout", v);
	shaderParallax.setUniformValue("cutout", v);
});
van.derive(() => {
	const v = blend.val ? 1 : 0;
	shader.setUniformValue("blend", v);
	shaderParallax.setUniformValue("blend", v);
});
van.derive(() => {
	meshRef.val;
	wire.val;
	parallax.val;
	applyVisibility();
});

world.ctx.on(ThreeContextEvents.Update, () => {
	applyLayout();
	orbit.update();
});

// ---------------------------------------------------------------------------------------------
// UI
function fromHtml(markup        )          {
	const t = document.createElement("template");
	t.innerHTML = markup.trim();
	return t.content.firstElementChild           ;
}

const ICON_PLAY = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13l11-6.5z"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"/></svg>';
const ICON_CHEVRON = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 15l6-6 6 6"/></svg>';

const noFocus = (e            )       => e.preventDefault();

// single choice: Impostor | Mesh
const modeButton = (text        , mesh         )              =>
	button(
		{
			class: "imp-seg-btn",
			role: "radio",
			"aria-checked": () => (meshRef.val === mesh ? "true" : "false"),
			"data-on": () => (meshRef.val === mesh ? "true" : "false"),
			onmousedown: noFocus,
			onclick: () => {
				meshRef.val = mesh;
			},
		},
		text,
	);

// multiple choice: Strips / Blend / Parallax / Wireframe, disabled while the source mesh is shown
const optionButton = (text        , state           , hint        )              =>
	button(
		{
			class: "imp-seg-btn",
			title: hint,
			"aria-pressed": () => (state.val ? "true" : "false"),
			"data-on": () => (state.val ? "true" : "false"),
			disabled: () => meshRef.val,
			onmousedown: noFocus,
			onclick: () => {
				state.val = !state.val;
			},
		},
		text,
	);

const controlsBar = div(
	{ class: "imp-controls" },
	div(
		{ class: "imp-row" },
		button(
			{
				class: "imp-play",
				title: "Camera orbit (Space)",
				"aria-label": () => (playing.val ? "Pause" : "Play"),
				onmousedown: noFocus,
				onclick: () => {
					playing.val = !playing.val;
				},
			},
			() => fromHtml(playing.val ? ICON_PAUSE : ICON_PLAY),
		),
		div({ class: "imp-seg", role: "radiogroup", "aria-label": "Draw" }, modeButton("Impostor", false), modeButton("Mesh", true)),
		div(
			{ class: "imp-seg imp-options", "data-disabled": () => (meshRef.val ? "true" : "false") },
			optionButton("Strips", strips, "8 silhouette strips / full quad"),
			optionButton("Blend", blend, "3 weighted frames / nearest frame"),
			optionButton("Parallax", parallax, "Depth parallax correction / flat frame planes"),
			optionButton("Wireframe", wire, "Show the impostor triangles"),
		),
	),
);

const article = div({ class: "imp-article", lang: "en" });

// portrait only (hidden on wide screens by CSS): the handle on the top edge of the article sheet
const sheetToggle = button(
	{
		class: "imp-sheet-toggle",
		"aria-label": () => (sheetOpen.val ? "Lower the article" : "Raise the article"),
		"aria-expanded": () => (sheetOpen.val ? "true" : "false"),
		onmousedown: noFocus,
		onclick: () => {
			sheetOpen.val = !sheetOpen.val;
		},
	},
	fromHtml(ICON_CHEVRON),
);
article.innerHTML = articleSource.replace(/asset:(\/[^"'\s)]+)/g, (_m        , path        ) => getUrl(path));

// ---------------------------------------------------------------------------------------------
// minimal syntax highlighting for the listings.
// Token classes: c comment, s string, k keyword, n number, C CONSTANT, f function call, p property, o operator.
// The language comes from the data-lang attribute of each <pre> (python, ts, json).
const PY_KEYWORDS = "def|return|for|in|if|elif|else|import|from|as|not|and|or|True|False|None|lambda|with|while|is";
const TS_KEYWORDS = "const|let|var|function|return|if|else|for|of|new|type|as|import|export|true|false|null|undefined|this";
const tokenRegex = (python         )         =>
	new RegExp(
		[
			python ? "(#.*$)" : "(\\/\\/.*$)",
			"(f?\"(?:[^\"\\\\\\n]|\\\\.)*\"|'(?:[^'\\\\\\n]|\\\\.)*'" + (python ? "" : "|`[^`]*`") + ")",
			`\\b(${python ? PY_KEYWORDS : TS_KEYWORDS})\\b`,
			"\\b(\\d+(?:\\.\\d+)?(?:e-?\\d+)?)\\b",
			"\\b([A-Z][A-Z0-9_]{2,})\\b",
			"\\b([A-Za-z_]\\w*)(?=\\s*\\()",
			"(?<=\\.)([A-Za-z_]\\w*)",
			"(=>|[=+\\-*/%<>!&|^?:~]+)",
		].join("|"),
		"gm",
	);
const TOKEN_CLASSES = ["c", "s", "k", "n", "C", "f", "p", "o"];
const escapeHtml = (s        )         => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

function highlight(code        , python         )         {
	const re = tokenRegex(python);
	let out = "";
	let last = 0;
	for (const m of code.matchAll(re)) {
		const index = m.index ?? 0;
		out += escapeHtml(code.slice(last, index));
		const group = m.slice(1).findIndex((g                    ) => g !== undefined);
		out += `<span class="${TOKEN_CLASSES[group]}">${escapeHtml(m[0])}</span>`;
		last = index + m[0].length;
	}
	return out + escapeHtml(code.slice(last));
}

for (const pre of Array.from(article.querySelectorAll("pre[data-lang]"))) {
	const lang = pre.getAttribute("data-lang");
	if (lang !== "python" && lang !== "ts" && lang !== "json") continue;   // shell stays plain
	pre.innerHTML = highlight(pre.textContent ?? "", lang === "python");
}

// ---------------------------------------------------------------------------------------------
// "Copy as Markdown": the article converted from its HTML (headings, paragraphs, lists, figures,
// code blocks with their language, tables)
const FENCE_LANG                         = { python: "python", ts: "ts", json: "json", shell: "bash" };

function inlineMd(node      )         {
	let out = "";
	node.childNodes.forEach((child           ) => {
		if (child.nodeType === Node.TEXT_NODE) {
			out += (child.textContent ?? "").replace(/\s+/g, " ");
			return;
		}
		if (!(child instanceof HTMLElement)) return;
		const inner = inlineMd(child);
		switch (child.tagName) {
			case "CODE":
				out += "`" + (child.textContent ?? "") + "`";
				break;
			case "EM":
			case "I":
				out += `*${inner}*`;
				break;
			case "STRONG":
			case "B":
				out += `**${inner}**`;
				break;
			case "A":
				out += `[${inner}](${(child                     ).href})`;
				break;
			case "SUP":
				out += `^${inner}`;
				break;
			case "SUB":
				out += `_${inner}`;
				break;
			default:
				out += inner;
		}
	});
	return out;
}

function codeMd(block         )         {
	const pre = block.querySelector("pre");
	const lang = FENCE_LANG[pre?.getAttribute("data-lang") ?? ""] ?? "";
	const file = block.querySelector(".code-file")?.textContent ?? "";
	const code = (pre?.textContent ?? "").replace(/\n+$/, "");
	return (file ? `*${file}*\n\n` : "") + "```" + lang + "\n" + code + "\n```";
}

function blockMd(el         )         {
	const tag = el.tagName;
	if (el.classList.contains("imp-copy")) return "";
	if (/^H[1-6]$/.test(tag)) return "#".repeat(Number(tag[1])) + " " + inlineMd(el).trim();
	if (tag === "P") return inlineMd(el).trim();
	if (tag === "UL" || tag === "OL") {
		return Array.from(el.children)
			.map((li         , i        ) => (tag === "OL" ? `${i + 1}. ` : "- ") + inlineMd(li).trim())
			.join("\n");
	}
	if (tag === "FIGURE") {
		const img = el.querySelector("img");
		const caption = el.querySelector("figcaption");
		return `![${img?.alt ?? ""}](${img?.src ?? ""})` + (caption ? `\n\n*${inlineMd(caption).trim()}*` : "");
	}
	if (el.classList.contains("code")) return codeMd(el);
	if (tag === "DETAILS") {
		const summary = el.querySelector("summary")?.textContent?.trim() ?? "";
		const code = el.querySelector(".code");
		return `**${summary}**\n\n` + (code ? codeMd(code) : "");
	}
	if (el.classList.contains("table")) {
		const rows = Array.from(el.querySelectorAll("tr")).map((tr         ) =>
			"| " + Array.from(tr.children).map((c         ) => inlineMd(c).trim().replace(/\|/g, "\\|")).join(" | ") + " |",
		);
		if (rows.length === 0) return "";
		const cols = el.querySelectorAll("tr")[0].children.length;
		rows.splice(1, 0, "|" + " --- |".repeat(cols));
		return rows.join("\n");
	}
	if (tag === "HEADER" || tag === "DIV") return Array.from(el.children).map(blockMd).filter(Boolean).join("\n\n");
	return "";
}

const articleMarkdown = ()         => Array.from(article.children).map(blockMd).filter(Boolean).join("\n\n") + "\n";

async function copyText(text        )                   {
	try {
		await navigator.clipboard.writeText(text);
		return true;
	} catch {
		// the world runs in a sandboxed frame; fall back to a temporary textarea
		const area = document.createElement("textarea");
		area.value = text;
		area.setAttribute("readonly", "");
		area.className = "imp-copy-buffer";
		document.body.appendChild(area);
		area.select();
		const ok = document.execCommand("copy");
		area.remove();
		return ok;
	}
}

const copyState = van.state                            ("idle");
const copyButton = button(
	{
		class: "imp-copy",
		"data-state": copyState,
		onmousedown: noFocus,
		onclick: async () => {
			copyState.val = (await copyText(articleMarkdown())) ? "done" : "failed";
			window.setTimeout(() => {
				copyState.val = "idle";
			}, 1800);
		},
	},
	() => (copyState.val === "done" ? "Copied" : copyState.val === "failed" ? "Copy failed" : "Copy as Markdown"),
);
article.querySelector(".doc-head")?.append(copyButton);

const internals = internalsModule.mount({
	blend,
	parallax,
	strips,
	meshRef,
	target: () => parallaxObj ?? impostorObj,
	meshTriangles: () => realTriangles,
});

modules.html.append(
	div({ class: "imp-ui", "data-sheet": () => (sheetOpen.val ? "open" : "closed") }, controlsBar, internals.element, article, sheetToggle),
);

//# kvy-ts-source=Ly8gSW1wb3N0b3Igc2hvd2Nhc2U6IG9yYml0IGNhbWVyYSBhcm91bmQgdGhlIGltcG9zdG9yLCBjb21wb3NpdGlvbiBzaGlmdGVkIGludG8gdGhlIHNjZW5lIGFyZWEsCi8vIGEgY29udHJvbCBiYXIgb24gdG9wLCB0aGUgSW50ZXJuYWxzIHBhbmVscyB1bmRlciB0aGUgc2NlbmUgKC9JbnRlcm5hbHMpIGFuZCB0aGUgYXJ0aWNsZSBvdmVybGF5Ci8vIChyaWdodCB0aGlyZCBvbiB3aWRlIHNjcmVlbnMsIGJvdHRvbSBzaGVldCBvbiBwb3J0cmFpdCkuCmNvbnN0IHsgT3JiaXRDb250cm9scyB9ID0gcmVxdWlyZSgidGhyZWUvYWRkb25zL2NvbnRyb2xzL09yYml0Q29udHJvbHMuanMiKTsKCnR5cGUgU2hhZGVyQXNzZXQgPSB7IHNldFVuaWZvcm1WYWx1ZShrZXk6IHN0cmluZywgdmFsdWU6IHVua25vd24pOiB2b2lkIH07CnR5cGUgSW1wb3N0b3JEYXRhID0gewoJZ3JpZDogbnVtYmVyOwoJcmFkaXVzOiBudW1iZXI7CgljZW50ZXI6IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXTsKCXBhY2tlZDogW251bWJlciwgbnVtYmVyXVtdOwoJc2lsaG91ZXR0ZTogbnVtYmVyW107Cn07CnR5cGUgQm9vbFN0YXRlID0geyB2YWw6IGJvb2xlYW4gfTsKCmNvbnN0IGRhdGEgPSByZXF1aXJlKCIvSW1wb3N0b3IvaW1wb3N0b3JEYXRhLmpzb24iKSBhcyBJbXBvc3RvckRhdGE7CmNvbnN0IHNoYWRlciA9IHJlcXVpcmUoIi9JbXBvc3Rvci9JbXBvc3RvclN0cmlwcyIpIGFzIFNoYWRlckFzc2V0OwovLyBzYW1lIGltcG9zdG9yIHdpdGggZGVwdGggcGFyYWxsYXggY29ycmVjdGlvbiAoVHJlZUltcG9zdG9yUGFyYWxsYXgpOyB0aGUgUGFyYWxsYXggdG9nZ2xlIHBpY2tzIG9uZQpjb25zdCBzaGFkZXJQYXJhbGxheCA9IHJlcXVpcmUoIi9JbXBvc3Rvci9JbXBvc3RvclN0cmlwc1BhcmFsbGF4IikgYXMgU2hhZGVyQXNzZXQ7CmNvbnN0IGFydGljbGVTb3VyY2UgPSByZXF1aXJlKCIvQXJ0aWNsZS90dXRvcmlhbF92My50eHQiKSBhcyBzdHJpbmc7Ci8vIGxpdmUgcGFuZWxzIHVuZGVyIHRoZSBzY2VuZTogd2hhdCB0aGUgc2hhZGVyIGRvZXMgZm9yIHRoZSBjdXJyZW50IGNhbWVyYSwgc3RlcCBieSBzdGVwICgvSW50ZXJuYWxzKQp0eXBlIEludGVybmFsc01vZHVsZSA9IHsKCW1vdW50KG9wdGlvbnM6IHsKCQlibGVuZDogQm9vbFN0YXRlOwoJCXBhcmFsbGF4OiBCb29sU3RhdGU7CgkJc3RyaXBzOiBCb29sU3RhdGU7CgkJbWVzaFJlZjogQm9vbFN0YXRlOwoJCXRhcmdldCgpOiBUSFJFRS5PYmplY3QzRCB8IHVuZGVmaW5lZDsKCQltZXNoVHJpYW5nbGVzKCk6IG51bWJlcjsKCX0pOiB7IGVsZW1lbnQ6IEhUTUxFbGVtZW50IH07Cn07CmNvbnN0IGludGVybmFsc01vZHVsZSA9IHJlcXVpcmUoIi9JbnRlcm5hbHMvaW50ZXJuYWxzLnRzIikgYXMgSW50ZXJuYWxzTW9kdWxlOwoKY29uc3QgeyBkaXYsIGJ1dHRvbiB9ID0gdmFuLnRhZ3M7CgovLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0KLy8gc3RhdGUKY29uc3QgcGxheWluZyA9IHZhbi5zdGF0ZSh0cnVlKTsKY29uc3Qgc3RyaXBzID0gdmFuLnN0YXRlKHRydWUpOwpjb25zdCB3aXJlID0gdmFuLnN0YXRlKHRydWUpOwpjb25zdCBibGVuZCA9IHZhbi5zdGF0ZSh0cnVlKTsKY29uc3QgcGFyYWxsYXggPSB2YW4uc3RhdGUodHJ1ZSk7CmNvbnN0IG1lc2hSZWYgPSB2YW4uc3RhdGUoZmFsc2UpOwovLyBwb3J0cmFpdDogdGhlIGFydGljbGUgc2hlZXQgaXMgc2hvcnQgYnkgZGVmYXVsdCBhbmQgY2FuIGJlIG9wZW5lZCBoaWdoZXIKY29uc3Qgc2hlZXRPcGVuID0gdmFuLnN0YXRlKGZhbHNlKTsKCi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLQovLyBsYXlvdXQ6IHdpZGUgc2NyZWVucyBrZWVwIHRoZSBzY2VuZSBpbiB0aGUgbGVmdCAyLzMsIHBvcnRyYWl0IHNjcmVlbnMgYWJvdmUgdGhlIGFydGljbGUgc2hlZXQKLy8gKHNob3J0IGJ5IGRlZmF1bHQsIG9wZW5lZCBoaWdoZXIgd2l0aCBpdHMgaGFuZGxlKS4gU0NFTkVfVE9QX1NIQVJFIGlzIHRoZSBzY2VuZSBoZWlnaHQgdGhlIHBvcnRyYWl0Ci8vIGZvdiB3YXMgdHVuZWQgZm9yLgpjb25zdCBQT1JUUkFJVF9RVUVSWSA9ICIobWF4LWFzcGVjdC1yYXRpbzogMS8xKSwgKG1heC13aWR0aDogNzIwcHgpIjsKY29uc3QgcG9ydHJhaXRNZWRpYSA9IHdpbmRvdy5tYXRjaE1lZGlhKFBPUlRSQUlUX1FVRVJZKTsKY29uc3QgU0NFTkVfVE9QX1NIQVJFID0gMC41ODsKCmNvbnN0IGNhbWVyYSA9IHdvcmxkLmN0eC5jYW1lcmEgYXMgVEhSRUUuUGVyc3BlY3RpdmVDYW1lcmE7CmNvbnN0IGNhbnZhcyA9IHdvcmxkLmN0eC5yZW5kZXJlci5kb21FbGVtZW50IGFzIEhUTUxDYW52YXNFbGVtZW50OwovLyBvcmJpdCB0YXJnZXQgYXQgdGhlIG1pZGRsZSBvZiB0aGUgdHJlZSBoZWlnaHQsIHNvIGl0IHNpdHMgY2VudGVyZWQgYmV0d2VlbiB0aGUgYmFyIGFuZCB0aGUgcGFuZWxzCmNvbnN0IHRhcmdldCA9IG5ldyBUSFJFRS5WZWN0b3IzKGRhdGEuY2VudGVyWzBdLCAzLjQsIGRhdGEuY2VudGVyWzJdKTsKCmxldCBsYXN0S2V5ID0gIiI7CgovLyBUaGUgc2NlbmUgYXJlYSBpcyBub3QgY2VudGVyZWQgaW4gdGhlIGNhbnZhcywgc28gdGhlIHByb2plY3Rpb24gaXMgc2hpZnRlZCB3aXRoIHNldFZpZXdPZmZzZXQ6Ci8vIHRoZSBjYW1lcmEgcmVuZGVycyBhIHdpbmRvdyBvZiBhIGxhcmdlciB2aXJ0dWFsIGltYWdlIHdob3NlIGNlbnRlciAodGhlIHByaW5jaXBhbCBwb2ludCkgbGFuZHMKLy8gaW4gdGhlIG1pZGRsZSBvZiB0aGUgZnJlZSBwYXJ0IG9mIHRoZSBzY2VuZSBhcmVhLCBiZXR3ZWVuIHRoZSBjb250cm9sIGJhciBhbmQgdGhlIEludGVybmFscyBwYW5lbHMuCi8vIGFzcGVjdCBtdXN0IGJlIHRoZSBhc3BlY3Qgb2YgdGhhdCB2aXJ0dWFsIGltYWdlLgpmdW5jdGlvbiBhcHBseUxheW91dCgpOiB2b2lkIHsKCWNvbnN0IHcgPSBjYW52YXMuY2xpZW50V2lkdGg7Cgljb25zdCBoID0gY2FudmFzLmNsaWVudEhlaWdodDsKCWlmICh3ID09PSAwIHx8IGggPT09IDApIHJldHVybjsKCWNvbnN0IHBvcnRyYWl0ID0gcG9ydHJhaXRNZWRpYS5tYXRjaGVzOwoJLy8gc2NlbmUgYXJlYTogdGhlIHdob2xlIGhlaWdodCBvbiB3aWRlIHNjcmVlbnMsIGFib3ZlIHRoZSBhcnRpY2xlIHNoZWV0IG9uIHBvcnRyYWl0Cgljb25zdCBhcmVhSCA9IHBvcnRyYWl0ID8gTWF0aC5tYXgoYXJ0aWNsZS5vZmZzZXRUb3AsIGggKiAwLjIpIDogaDsKCWNvbnN0IHRvcCA9IE1hdGgubWluKGNvbnRyb2xzQmFyLm9mZnNldFRvcCArIGNvbnRyb2xzQmFyLm9mZnNldEhlaWdodCwgYXJlYUggKiAwLjMpOwoJY29uc3Qgc3RyaXAgPSBpbnRlcm5hbHMuZWxlbWVudDsKCWNvbnN0IGJvdHRvbSA9IHN0cmlwLm9mZnNldEhlaWdodCA+IDAgPyBNYXRoLm1pbihNYXRoLm1heChhcmVhSCAtIHN0cmlwLm9mZnNldFRvcCwgMCksIGFyZWFIICogMC40NSkgOiAwOwoJY29uc3QgZnJlZUggPSBNYXRoLm1heChhcmVhSCAtIHRvcCAtIGJvdHRvbSwgYXJlYUggKiAwLjI1KTsKCWNvbnN0IHB5ID0gdG9wICsgZnJlZUggLyAyOyAvLyBwcmluY2lwYWwgcG9pbnQsIHB4IGZyb20gdGhlIHRvcCBvZiB0aGUgY2FudmFzCgljb25zdCBmdWxsVyA9IHBvcnRyYWl0ID8gdyA6ICh3ICogNCkgLyAzOwoJY29uc3QgZnVsbEggPSAyICogTWF0aC5tYXgocHksIGggLSBweSk7Cgljb25zdCBrZXkgPSBgJHt3fXgke2h9OiR7cG9ydHJhaXR9OiR7YXJlYUh9OiR7dG9wfToke2JvdHRvbX1gOwoJaWYgKGtleSA9PT0gbGFzdEtleSAmJiBNYXRoLmFicyhjYW1lcmEuYXNwZWN0IC0gZnVsbFcgLyBmdWxsSCkgPCAxZS02KSByZXR1cm47CglsYXN0S2V5ID0ga2V5OwoJY29uc3Qgb2ZmWCA9IHBvcnRyYWl0ID8gMCA6IHcgLyAzOwoJY29uc3Qgb2ZmWSA9IGZ1bGxIIC8gMiAtIHB5OwoJLy8gdmVydGljYWwgZm92IHRoZSB3aG9sZSBzY2VuZSBhcmVhIGhhZCBiZWZvcmUgdGhlIGJhcnM6IDM2IGRlZyAoNDYgb24gcG9ydHJhaXQsIGZvciBhIHNjZW5lIG9mCgkvLyBTQ0VORV9UT1BfU0hBUkUgb2YgdGhlIGhlaWdodCksIHdpZGVuZWQgb24gbmFycm93IHNjcmVlbnMgc28gdGhlIGhvcml6b250YWwgZm92IHN0YXlzID49IDMwIGRlZwoJLy8gKDQwIG9uIHBvcnRyYWl0KS4gVGhlIGZyZWUgYXJlYSBub3cgc3BhbnMgdGhhdCBhbmdsZSwgc28gdGhlIHRyZWUgZml0cyB3aGF0ZXZlciBzcGFjZSBpcyBsZWZ0LgoJY29uc3QgYXJlYUZ1bGxIID0gcG9ydHJhaXQgPyBoICogKDEgKyAyICogKDAuNSAtIFNDRU5FX1RPUF9TSEFSRSAvIDIpKSA6IGg7Cgljb25zdCBtaW5IYWxmSCA9IE1hdGgudGFuKFRIUkVFLk1hdGhVdGlscy5kZWdUb1JhZChwb3J0cmFpdCA/IDIwIDogMTUpKTsKCWNvbnN0IGJhc2VGb3YgPSBNYXRoLm1heChwb3J0cmFpdCA/IDQ2IDogMzYsIFRIUkVFLk1hdGhVdGlscy5yYWRUb0RlZygyICogTWF0aC5hdGFuKG1pbkhhbGZIIC8gKGZ1bGxXIC8gYXJlYUZ1bGxIKSkpKTsKCWNvbnN0IHRhbkhhbGYgPSBNYXRoLnRhbihUSFJFRS5NYXRoVXRpbHMuZGVnVG9SYWQoYmFzZUZvdiAvIDIpKSAqICgocG9ydHJhaXQgPyBTQ0VORV9UT1BfU0hBUkUgKiBoIDogaCkgLyBhcmVhRnVsbEgpICogKGZ1bGxIIC8gZnJlZUgpOwoJY2FtZXJhLmZvdiA9IFRIUkVFLk1hdGhVdGlscy5yYWRUb0RlZygyICogTWF0aC5hdGFuKHRhbkhhbGYpKTsKCWNhbWVyYS5hc3BlY3QgPSBmdWxsVyAvIGZ1bGxIOwoJY2FtZXJhLnNldFZpZXdPZmZzZXQoZnVsbFcsIGZ1bGxILCBvZmZYLCBvZmZZLCB3LCBoKTsKCWNhbWVyYS51cGRhdGVQcm9qZWN0aW9uTWF0cml4KCk7Cn0KCi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLQovLyBvcmJpdCBjYW1lcmE6IHJvdGF0ZSArIHpvb20sIG5vIHBhbjsgZHJhZ2dpbmcgcGF1c2VzIHRoZSBhdXRvIG9yYml0LCB6b29taW5nIGRvZXMgbm90Ci8vIHN0YXJ0IGF0IHRoZSBsb3dlc3QgYW5nbGUgdGhlIG9yYml0IGFsbG93czogZnJvbSB0aGVyZSB0aGUgY2hhbmdlIGJldHdlZW4gZnJhbWVzIHJlYWRzIGJlc3QKY29uc3QgTUFYX1BPTEFSID0gTWF0aC5QSSAvIDIgLSAwLjA0OwpjYW1lcmEucG9zaXRpb24KCS5jb3B5KHRhcmdldCkKCS5hZGQobmV3IFRIUkVFLlZlY3RvcjMoKS5zZXRGcm9tU3BoZXJpY2FsKG5ldyBUSFJFRS5TcGhlcmljYWwoTWF0aC5oeXBvdCg0LjUsIDIuNiwgMTUuNSksIE1BWF9QT0xBUiwgTWF0aC5hdGFuMig0LjUsIDE1LjUpKSkpOwpjb25zdCBvcmJpdCA9IG5ldyBPcmJpdENvbnRyb2xzKGNhbWVyYSwgY2FudmFzKTsKb3JiaXQudGFyZ2V0LmNvcHkodGFyZ2V0KTsKb3JiaXQuZW5hYmxlUGFuID0gZmFsc2U7Cm9yYml0LmVuYWJsZURhbXBpbmcgPSB0cnVlOwpvcmJpdC5kYW1waW5nRmFjdG9yID0gMC4wODsKb3JiaXQucm90YXRlU3BlZWQgPSAwLjU1OwpvcmJpdC56b29tU3BlZWQgPSAwLjg7Cm9yYml0Lm1pbkRpc3RhbmNlID0gNi41OwpvcmJpdC5tYXhEaXN0YW5jZSA9IDM4OwpvcmJpdC5taW5Qb2xhckFuZ2xlID0gMC4wODsKb3JiaXQubWF4UG9sYXJBbmdsZSA9IE1BWF9QT0xBUjsKb3JiaXQuYXV0b1JvdGF0ZSA9IHRydWU7Cm9yYml0LmF1dG9Sb3RhdGVTcGVlZCA9IDEuMTsKb3JiaXQudXBkYXRlKCk7CgovLyBBIHNpbmdsZSBwb2ludGVyIHRoYXQgbW92ZXMgbW9yZSB0aGFuIDQgcHggaXMgYSByb3RhdGlvbjogcGF1c2UgdGhlIGF1dG8gb3JiaXQuCi8vIFdoZWVsIGFuZCB0d28tZmluZ2VyIHBpbmNoIG9ubHkgZG9sbHkgYW5kIGxlYXZlIGl0IHJ1bm5pbmcuCmNvbnN0IHBvaW50ZXJzID0gbmV3IE1hcDxudW1iZXIsIHsgeDogbnVtYmVyOyB5OiBudW1iZXIgfT4oKTsKY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoInBvaW50ZXJkb3duIiwgKGU6IFBvaW50ZXJFdmVudCkgPT4gewoJcG9pbnRlcnMuc2V0KGUucG9pbnRlcklkLCB7IHg6IGUuY2xpZW50WCwgeTogZS5jbGllbnRZIH0pOwp9KTsKY2FudmFzLmFkZEV2ZW50TGlzdGVuZXIoInBvaW50ZXJtb3ZlIiwgKGU6IFBvaW50ZXJFdmVudCkgPT4gewoJY29uc3Qgc3RhcnQgPSBwb2ludGVycy5nZXQoZS5wb2ludGVySWQpOwoJaWYgKCFzdGFydCB8fCBwb2ludGVycy5zaXplICE9PSAxKSByZXR1cm47CglpZiAoTWF0aC5oeXBvdChlLmNsaWVudFggLSBzdGFydC54LCBlLmNsaWVudFkgLSBzdGFydC55KSA+IDQpIHBsYXlpbmcudmFsID0gZmFsc2U7Cn0pOwpjb25zdCByZWxlYXNlUG9pbnRlciA9IChlOiBQb2ludGVyRXZlbnQpOiB2b2lkID0+IHsKCXBvaW50ZXJzLmRlbGV0ZShlLnBvaW50ZXJJZCk7Cn07CmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCJwb2ludGVydXAiLCByZWxlYXNlUG9pbnRlcik7CmNhbnZhcy5hZGRFdmVudExpc3RlbmVyKCJwb2ludGVyY2FuY2VsIiwgcmVsZWFzZVBvaW50ZXIpOwp3aW5kb3cuYWRkRXZlbnRMaXN0ZW5lcigia2V5ZG93biIsIChlOiBLZXlib2FyZEV2ZW50KSA9PiB7CglpZiAoZS5jb2RlID09PSAiU3BhY2UiKSB7CgkJZS5wcmV2ZW50RGVmYXVsdCgpOwoJCXBsYXlpbmcudmFsID0gIXBsYXlpbmcudmFsOwoJfQp9KTsKCnZhbi5kZXJpdmUoKCkgPT4gewoJb3JiaXQuYXV0b1JvdGF0ZSA9IHBsYXlpbmcudmFsOwp9KTsKCi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLQovLyBzY2VuZSBvYmplY3RzIGFuZCB0b2dnbGVzCmxldCBpbXBvc3Rvck9iajogVEhSRUUuT2JqZWN0M0QgfCB1bmRlZmluZWQ7CmxldCBwYXJhbGxheE9iajogVEhSRUUuT2JqZWN0M0QgfCB1bmRlZmluZWQ7CmxldCB3aXJlT2JqOiBUSFJFRS5PYmplY3QzRCB8IHVuZGVmaW5lZDsKbGV0IHJlYWxPYmo6IFRIUkVFLk9iamVjdDNEIHwgdW5kZWZpbmVkOwpsZXQgcmVhbFRyaWFuZ2xlcyA9IDA7CgpmdW5jdGlvbiBhcHBseVZpc2liaWxpdHkoKTogdm9pZCB7CglpZiAoaW1wb3N0b3JPYmopIGltcG9zdG9yT2JqLnZpc2libGUgPSAhbWVzaFJlZi52YWwgJiYgIXBhcmFsbGF4LnZhbDsKCWlmIChwYXJhbGxheE9iaikgcGFyYWxsYXhPYmoudmlzaWJsZSA9ICFtZXNoUmVmLnZhbCAmJiBwYXJhbGxheC52YWw7CglpZiAod2lyZU9iaikgd2lyZU9iai52aXNpYmxlID0gIW1lc2hSZWYudmFsICYmIHdpcmUudmFsOwoJaWYgKHJlYWxPYmopIHJlYWxPYmoudmlzaWJsZSA9IG1lc2hSZWYudmFsOwp9Cgp3b3JsZC5ldmVudHMub24oInNjZW5lLXJlYWR5IiwgKCkgPT4gewoJY29uc3Qgc2NlbmUgPSB3b3JsZC5jdHguc2NlbmU7CglpbXBvc3Rvck9iaiA9IHNjZW5lLmdldE9iamVjdEJ5TmFtZSgiVHJlZUltcG9zdG9yIik7CglwYXJhbGxheE9iaiA9IHNjZW5lLmdldE9iamVjdEJ5TmFtZSgiVHJlZUltcG9zdG9yUGFyYWxsYXgiKTsKCXdpcmVPYmogPSBzY2VuZS5nZXRPYmplY3RCeU5hbWUoIlRyZWVJbXBvc3RvcldpcmUiKTsKCXJlYWxPYmogPSBzY2VuZS5nZXRPYmplY3RCeU5hbWUoIlRyZWVSZWFsIik7CglyZWFsT2JqPy50cmF2ZXJzZSgoY2hpbGQ6IFRIUkVFLk9iamVjdDNEKSA9PiB7CgkJY29uc3QgbWVzaCA9IGNoaWxkIGFzIFRIUkVFLk1lc2g7CgkJaWYgKCFtZXNoLmlzTWVzaCkgcmV0dXJuOwoJCW1lc2guY2FzdFNoYWRvdyA9IHRydWU7CgkJY29uc3QgZyA9IG1lc2guZ2VvbWV0cnkgYXMgVEhSRUUuQnVmZmVyR2VvbWV0cnk7CgkJcmVhbFRyaWFuZ2xlcyArPSAoZy5pbmRleCA/IGcuaW5kZXguY291bnQgOiBnLmF0dHJpYnV0ZXMucG9zaXRpb24uY291bnQpIC8gMzsKCX0pOwoJYXBwbHlWaXNpYmlsaXR5KCk7Cn0pOwoKdmFuLmRlcml2ZSgoKSA9PiB7Cgljb25zdCB2ID0gc3RyaXBzLnZhbCA/IDEgOiAwOwoJc2hhZGVyLnNldFVuaWZvcm1WYWx1ZSgiY3V0b3V0Iiwgdik7CglzaGFkZXJQYXJhbGxheC5zZXRVbmlmb3JtVmFsdWUoImN1dG91dCIsIHYpOwp9KTsKdmFuLmRlcml2ZSgoKSA9PiB7Cgljb25zdCB2ID0gYmxlbmQudmFsID8gMSA6IDA7CglzaGFkZXIuc2V0VW5pZm9ybVZhbHVlKCJibGVuZCIsIHYpOwoJc2hhZGVyUGFyYWxsYXguc2V0VW5pZm9ybVZhbHVlKCJibGVuZCIsIHYpOwp9KTsKdmFuLmRlcml2ZSgoKSA9PiB7CgltZXNoUmVmLnZhbDsKCXdpcmUudmFsOwoJcGFyYWxsYXgudmFsOwoJYXBwbHlWaXNpYmlsaXR5KCk7Cn0pOwoKd29ybGQuY3R4Lm9uKFRocmVlQ29udGV4dEV2ZW50cy5VcGRhdGUsICgpID0+IHsKCWFwcGx5TGF5b3V0KCk7CglvcmJpdC51cGRhdGUoKTsKfSk7CgovLyAtLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0KLy8gVUkKZnVuY3Rpb24gZnJvbUh0bWwobWFya3VwOiBzdHJpbmcpOiBFbGVtZW50IHsKCWNvbnN0IHQgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCJ0ZW1wbGF0ZSIpOwoJdC5pbm5lckhUTUwgPSBtYXJrdXAudHJpbSgpOwoJcmV0dXJuIHQuY29udGVudC5maXJzdEVsZW1lbnRDaGlsZCBhcyBFbGVtZW50Owp9Cgpjb25zdCBJQ09OX1BMQVkgPSAnPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBkPSJNOCA1LjV2MTNsMTEtNi41eiIvPjwvc3ZnPic7CmNvbnN0IElDT05fUEFVU0UgPSAnPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBkPSJNNyA1aDMuNXYxNEg3ek0xMy41IDVIMTd2MTRoLTMuNXoiLz48L3N2Zz4nOwpjb25zdCBJQ09OX0NIRVZST04gPSAnPHN2ZyB2aWV3Qm94PSIwIDAgMjQgMjQiIGFyaWEtaGlkZGVuPSJ0cnVlIj48cGF0aCBkPSJNNiAxNWw2LTYgNiA2Ii8+PC9zdmc+JzsKCmNvbnN0IG5vRm9jdXMgPSAoZTogTW91c2VFdmVudCk6IHZvaWQgPT4gZS5wcmV2ZW50RGVmYXVsdCgpOwoKLy8gc2luZ2xlIGNob2ljZTogSW1wb3N0b3IgfCBNZXNoCmNvbnN0IG1vZGVCdXR0b24gPSAodGV4dDogc3RyaW5nLCBtZXNoOiBib29sZWFuKTogSFRNTEVsZW1lbnQgPT4KCWJ1dHRvbigKCQl7CgkJCWNsYXNzOiAiaW1wLXNlZy1idG4iLAoJCQlyb2xlOiAicmFkaW8iLAoJCQkiYXJpYS1jaGVja2VkIjogKCkgPT4gKG1lc2hSZWYudmFsID09PSBtZXNoID8gInRydWUiIDogImZhbHNlIiksCgkJCSJkYXRhLW9uIjogKCkgPT4gKG1lc2hSZWYudmFsID09PSBtZXNoID8gInRydWUiIDogImZhbHNlIiksCgkJCW9ubW91c2Vkb3duOiBub0ZvY3VzLAoJCQlvbmNsaWNrOiAoKSA9PiB7CgkJCQltZXNoUmVmLnZhbCA9IG1lc2g7CgkJCX0sCgkJfSwKCQl0ZXh0LAoJKTsKCi8vIG11bHRpcGxlIGNob2ljZTogU3RyaXBzIC8gQmxlbmQgLyBQYXJhbGxheCAvIFdpcmVmcmFtZSwgZGlzYWJsZWQgd2hpbGUgdGhlIHNvdXJjZSBtZXNoIGlzIHNob3duCmNvbnN0IG9wdGlvbkJ1dHRvbiA9ICh0ZXh0OiBzdHJpbmcsIHN0YXRlOiBCb29sU3RhdGUsIGhpbnQ6IHN0cmluZyk6IEhUTUxFbGVtZW50ID0+CglidXR0b24oCgkJewoJCQljbGFzczogImltcC1zZWctYnRuIiwKCQkJdGl0bGU6IGhpbnQsCgkJCSJhcmlhLXByZXNzZWQiOiAoKSA9PiAoc3RhdGUudmFsID8gInRydWUiIDogImZhbHNlIiksCgkJCSJkYXRhLW9uIjogKCkgPT4gKHN0YXRlLnZhbCA/ICJ0cnVlIiA6ICJmYWxzZSIpLAoJCQlkaXNhYmxlZDogKCkgPT4gbWVzaFJlZi52YWwsCgkJCW9ubW91c2Vkb3duOiBub0ZvY3VzLAoJCQlvbmNsaWNrOiAoKSA9PiB7CgkJCQlzdGF0ZS52YWwgPSAhc3RhdGUudmFsOwoJCQl9LAoJCX0sCgkJdGV4dCwKCSk7Cgpjb25zdCBjb250cm9sc0JhciA9IGRpdigKCXsgY2xhc3M6ICJpbXAtY29udHJvbHMiIH0sCglkaXYoCgkJeyBjbGFzczogImltcC1yb3ciIH0sCgkJYnV0dG9uKAoJCQl7CgkJCQljbGFzczogImltcC1wbGF5IiwKCQkJCXRpdGxlOiAiQ2FtZXJhIG9yYml0IChTcGFjZSkiLAoJCQkJImFyaWEtbGFiZWwiOiAoKSA9PiAocGxheWluZy52YWwgPyAiUGF1c2UiIDogIlBsYXkiKSwKCQkJCW9ubW91c2Vkb3duOiBub0ZvY3VzLAoJCQkJb25jbGljazogKCkgPT4gewoJCQkJCXBsYXlpbmcudmFsID0gIXBsYXlpbmcudmFsOwoJCQkJfSwKCQkJfSwKCQkJKCkgPT4gZnJvbUh0bWwocGxheWluZy52YWwgPyBJQ09OX1BBVVNFIDogSUNPTl9QTEFZKSwKCQkpLAoJCWRpdih7IGNsYXNzOiAiaW1wLXNlZyIsIHJvbGU6ICJyYWRpb2dyb3VwIiwgImFyaWEtbGFiZWwiOiAiRHJhdyIgfSwgbW9kZUJ1dHRvbigiSW1wb3N0b3IiLCBmYWxzZSksIG1vZGVCdXR0b24oIk1lc2giLCB0cnVlKSksCgkJZGl2KAoJCQl7IGNsYXNzOiAiaW1wLXNlZyBpbXAtb3B0aW9ucyIsICJkYXRhLWRpc2FibGVkIjogKCkgPT4gKG1lc2hSZWYudmFsID8gInRydWUiIDogImZhbHNlIikgfSwKCQkJb3B0aW9uQnV0dG9uKCJTdHJpcHMiLCBzdHJpcHMsICI4IHNpbGhvdWV0dGUgc3RyaXBzIC8gZnVsbCBxdWFkIiksCgkJCW9wdGlvbkJ1dHRvbigiQmxlbmQiLCBibGVuZCwgIjMgd2VpZ2h0ZWQgZnJhbWVzIC8gbmVhcmVzdCBmcmFtZSIpLAoJCQlvcHRpb25CdXR0b24oIlBhcmFsbGF4IiwgcGFyYWxsYXgsICJEZXB0aCBwYXJhbGxheCBjb3JyZWN0aW9uIC8gZmxhdCBmcmFtZSBwbGFuZXMiKSwKCQkJb3B0aW9uQnV0dG9uKCJXaXJlZnJhbWUiLCB3aXJlLCAiU2hvdyB0aGUgaW1wb3N0b3IgdHJpYW5nbGVzIiksCgkJKSwKCSksCik7Cgpjb25zdCBhcnRpY2xlID0gZGl2KHsgY2xhc3M6ICJpbXAtYXJ0aWNsZSIsIGxhbmc6ICJlbiIgfSk7CgovLyBwb3J0cmFpdCBvbmx5IChoaWRkZW4gb24gd2lkZSBzY3JlZW5zIGJ5IENTUyk6IHRoZSBoYW5kbGUgb24gdGhlIHRvcCBlZGdlIG9mIHRoZSBhcnRpY2xlIHNoZWV0CmNvbnN0IHNoZWV0VG9nZ2xlID0gYnV0dG9uKAoJewoJCWNsYXNzOiAiaW1wLXNoZWV0LXRvZ2dsZSIsCgkJImFyaWEtbGFiZWwiOiAoKSA9PiAoc2hlZXRPcGVuLnZhbCA/ICJMb3dlciB0aGUgYXJ0aWNsZSIgOiAiUmFpc2UgdGhlIGFydGljbGUiKSwKCQkiYXJpYS1leHBhbmRlZCI6ICgpID0+IChzaGVldE9wZW4udmFsID8gInRydWUiIDogImZhbHNlIiksCgkJb25tb3VzZWRvd246IG5vRm9jdXMsCgkJb25jbGljazogKCkgPT4gewoJCQlzaGVldE9wZW4udmFsID0gIXNoZWV0T3Blbi52YWw7CgkJfSwKCX0sCglmcm9tSHRtbChJQ09OX0NIRVZST04pLAopOwphcnRpY2xlLmlubmVySFRNTCA9IGFydGljbGVTb3VyY2UucmVwbGFjZSgvYXNzZXQ6KFwvW14iJ1xzKV0rKS9nLCAoX206IHN0cmluZywgcGF0aDogc3RyaW5nKSA9PiBnZXRVcmwocGF0aCkpOwoKLy8gLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tCi8vIG1pbmltYWwgc3ludGF4IGhpZ2hsaWdodGluZyBmb3IgdGhlIGxpc3RpbmdzLgovLyBUb2tlbiBjbGFzc2VzOiBjIGNvbW1lbnQsIHMgc3RyaW5nLCBrIGtleXdvcmQsIG4gbnVtYmVyLCBDIENPTlNUQU5ULCBmIGZ1bmN0aW9uIGNhbGwsIHAgcHJvcGVydHksIG8gb3BlcmF0b3IuCi8vIFRoZSBsYW5ndWFnZSBjb21lcyBmcm9tIHRoZSBkYXRhLWxhbmcgYXR0cmlidXRlIG9mIGVhY2ggPHByZT4gKHB5dGhvbiwgdHMsIGpzb24pLgpjb25zdCBQWV9LRVlXT1JEUyA9ICJkZWZ8cmV0dXJufGZvcnxpbnxpZnxlbGlmfGVsc2V8aW1wb3J0fGZyb218YXN8bm90fGFuZHxvcnxUcnVlfEZhbHNlfE5vbmV8bGFtYmRhfHdpdGh8d2hpbGV8aXMiOwpjb25zdCBUU19LRVlXT1JEUyA9ICJjb25zdHxsZXR8dmFyfGZ1bmN0aW9ufHJldHVybnxpZnxlbHNlfGZvcnxvZnxuZXd8dHlwZXxhc3xpbXBvcnR8ZXhwb3J0fHRydWV8ZmFsc2V8bnVsbHx1bmRlZmluZWR8dGhpcyI7CmNvbnN0IHRva2VuUmVnZXggPSAocHl0aG9uOiBib29sZWFuKTogUmVnRXhwID0+CgluZXcgUmVnRXhwKAoJCVsKCQkJcHl0aG9uID8gIigjLiokKSIgOiAiKFxcL1xcLy4qJCkiLAoJCQkiKGY/XCIoPzpbXlwiXFxcXFxcbl18XFxcXC4pKlwifCcoPzpbXidcXFxcXFxuXXxcXFxcLikqJyIgKyAocHl0aG9uID8gIiIgOiAifGBbXmBdKmAiKSArICIpIiwKCQkJYFxcYigke3B5dGhvbiA/IFBZX0tFWVdPUkRTIDogVFNfS0VZV09SRFN9KVxcYmAsCgkJCSJcXGIoXFxkKyg/OlxcLlxcZCspPyg/OmUtP1xcZCspPylcXGIiLAoJCQkiXFxiKFtBLVpdW0EtWjAtOV9dezIsfSlcXGIiLAoJCQkiXFxiKFtBLVphLXpfXVxcdyopKD89XFxzKlxcKCkiLAoJCQkiKD88PVxcLikoW0EtWmEtel9dXFx3KikiLAoJCQkiKD0+fFs9K1xcLSovJTw+ISZ8Xj86fl0rKSIsCgkJXS5qb2luKCJ8IiksCgkJImdtIiwKCSk7CmNvbnN0IFRPS0VOX0NMQVNTRVMgPSBbImMiLCAicyIsICJrIiwgIm4iLCAiQyIsICJmIiwgInAiLCAibyJdOwpjb25zdCBlc2NhcGVIdG1sID0gKHM6IHN0cmluZyk6IHN0cmluZyA9PiBzLnJlcGxhY2UoLyYvZywgIiZhbXA7IikucmVwbGFjZSgvPC9nLCAiJmx0OyIpLnJlcGxhY2UoLz4vZywgIiZndDsiKTsKCmZ1bmN0aW9uIGhpZ2hsaWdodChjb2RlOiBzdHJpbmcsIHB5dGhvbjogYm9vbGVhbik6IHN0cmluZyB7Cgljb25zdCByZSA9IHRva2VuUmVnZXgocHl0aG9uKTsKCWxldCBvdXQgPSAiIjsKCWxldCBsYXN0ID0gMDsKCWZvciAoY29uc3QgbSBvZiBjb2RlLm1hdGNoQWxsKHJlKSkgewoJCWNvbnN0IGluZGV4ID0gbS5pbmRleCA/PyAwOwoJCW91dCArPSBlc2NhcGVIdG1sKGNvZGUuc2xpY2UobGFzdCwgaW5kZXgpKTsKCQljb25zdCBncm91cCA9IG0uc2xpY2UoMSkuZmluZEluZGV4KChnOiBzdHJpbmcgfCB1bmRlZmluZWQpID0+IGcgIT09IHVuZGVmaW5lZCk7CgkJb3V0ICs9IGA8c3BhbiBjbGFzcz0iJHtUT0tFTl9DTEFTU0VTW2dyb3VwXX0iPiR7ZXNjYXBlSHRtbChtWzBdKX08L3NwYW4+YDsKCQlsYXN0ID0gaW5kZXggKyBtWzBdLmxlbmd0aDsKCX0KCXJldHVybiBvdXQgKyBlc2NhcGVIdG1sKGNvZGUuc2xpY2UobGFzdCkpOwp9Cgpmb3IgKGNvbnN0IHByZSBvZiBBcnJheS5mcm9tKGFydGljbGUucXVlcnlTZWxlY3RvckFsbCgicHJlW2RhdGEtbGFuZ10iKSkpIHsKCWNvbnN0IGxhbmcgPSBwcmUuZ2V0QXR0cmlidXRlKCJkYXRhLWxhbmciKTsKCWlmIChsYW5nICE9PSAicHl0aG9uIiAmJiBsYW5nICE9PSAidHMiICYmIGxhbmcgIT09ICJqc29uIikgY29udGludWU7ICAgLy8gc2hlbGwgc3RheXMgcGxhaW4KCXByZS5pbm5lckhUTUwgPSBoaWdobGlnaHQocHJlLnRleHRDb250ZW50ID8/ICIiLCBsYW5nID09PSAicHl0aG9uIik7Cn0KCi8vIC0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLS0tLQovLyAiQ29weSBhcyBNYXJrZG93biI6IHRoZSBhcnRpY2xlIGNvbnZlcnRlZCBmcm9tIGl0cyBIVE1MIChoZWFkaW5ncywgcGFyYWdyYXBocywgbGlzdHMsIGZpZ3VyZXMsCi8vIGNvZGUgYmxvY2tzIHdpdGggdGhlaXIgbGFuZ3VhZ2UsIHRhYmxlcykKY29uc3QgRkVOQ0VfTEFORzogUmVjb3JkPHN0cmluZywgc3RyaW5nPiA9IHsgcHl0aG9uOiAicHl0aG9uIiwgdHM6ICJ0cyIsIGpzb246ICJqc29uIiwgc2hlbGw6ICJiYXNoIiB9OwoKZnVuY3Rpb24gaW5saW5lTWQobm9kZTogTm9kZSk6IHN0cmluZyB7CglsZXQgb3V0ID0gIiI7Cglub2RlLmNoaWxkTm9kZXMuZm9yRWFjaCgoY2hpbGQ6IENoaWxkTm9kZSkgPT4gewoJCWlmIChjaGlsZC5ub2RlVHlwZSA9PT0gTm9kZS5URVhUX05PREUpIHsKCQkJb3V0ICs9IChjaGlsZC50ZXh0Q29udGVudCA/PyAiIikucmVwbGFjZSgvXHMrL2csICIgIik7CgkJCXJldHVybjsKCQl9CgkJaWYgKCEoY2hpbGQgaW5zdGFuY2VvZiBIVE1MRWxlbWVudCkpIHJldHVybjsKCQljb25zdCBpbm5lciA9IGlubGluZU1kKGNoaWxkKTsKCQlzd2l0Y2ggKGNoaWxkLnRhZ05hbWUpIHsKCQkJY2FzZSAiQ09ERSI6CgkJCQlvdXQgKz0gImAiICsgKGNoaWxkLnRleHRDb250ZW50ID8/ICIiKSArICJgIjsKCQkJCWJyZWFrOwoJCQljYXNlICJFTSI6CgkJCWNhc2UgIkkiOgoJCQkJb3V0ICs9IGAqJHtpbm5lcn0qYDsKCQkJCWJyZWFrOwoJCQljYXNlICJTVFJPTkciOgoJCQljYXNlICJCIjoKCQkJCW91dCArPSBgKioke2lubmVyfSoqYDsKCQkJCWJyZWFrOwoJCQljYXNlICJBIjoKCQkJCW91dCArPSBgWyR7aW5uZXJ9XSgkeyhjaGlsZCBhcyBIVE1MQW5jaG9yRWxlbWVudCkuaHJlZn0pYDsKCQkJCWJyZWFrOwoJCQljYXNlICJTVVAiOgoJCQkJb3V0ICs9IGBeJHtpbm5lcn1gOwoJCQkJYnJlYWs7CgkJCWNhc2UgIlNVQiI6CgkJCQlvdXQgKz0gYF8ke2lubmVyfWA7CgkJCQlicmVhazsKCQkJZGVmYXVsdDoKCQkJCW91dCArPSBpbm5lcjsKCQl9Cgl9KTsKCXJldHVybiBvdXQ7Cn0KCmZ1bmN0aW9uIGNvZGVNZChibG9jazogRWxlbWVudCk6IHN0cmluZyB7Cgljb25zdCBwcmUgPSBibG9jay5xdWVyeVNlbGVjdG9yKCJwcmUiKTsKCWNvbnN0IGxhbmcgPSBGRU5DRV9MQU5HW3ByZT8uZ2V0QXR0cmlidXRlKCJkYXRhLWxhbmciKSA/PyAiIl0gPz8gIiI7Cgljb25zdCBmaWxlID0gYmxvY2sucXVlcnlTZWxlY3RvcigiLmNvZGUtZmlsZSIpPy50ZXh0Q29udGVudCA/PyAiIjsKCWNvbnN0IGNvZGUgPSAocHJlPy50ZXh0Q29udGVudCA/PyAiIikucmVwbGFjZSgvXG4rJC8sICIiKTsKCXJldHVybiAoZmlsZSA/IGAqJHtmaWxlfSpcblxuYCA6ICIiKSArICJgYGAiICsgbGFuZyArICJcbiIgKyBjb2RlICsgIlxuYGBgIjsKfQoKZnVuY3Rpb24gYmxvY2tNZChlbDogRWxlbWVudCk6IHN0cmluZyB7Cgljb25zdCB0YWcgPSBlbC50YWdOYW1lOwoJaWYgKGVsLmNsYXNzTGlzdC5jb250YWlucygiaW1wLWNvcHkiKSkgcmV0dXJuICIiOwoJaWYgKC9eSFsxLTZdJC8udGVzdCh0YWcpKSByZXR1cm4gIiMiLnJlcGVhdChOdW1iZXIodGFnWzFdKSkgKyAiICIgKyBpbmxpbmVNZChlbCkudHJpbSgpOwoJaWYgKHRhZyA9PT0gIlAiKSByZXR1cm4gaW5saW5lTWQoZWwpLnRyaW0oKTsKCWlmICh0YWcgPT09ICJVTCIgfHwgdGFnID09PSAiT0wiKSB7CgkJcmV0dXJuIEFycmF5LmZyb20oZWwuY2hpbGRyZW4pCgkJCS5tYXAoKGxpOiBFbGVtZW50LCBpOiBudW1iZXIpID0+ICh0YWcgPT09ICJPTCIgPyBgJHtpICsgMX0uIGAgOiAiLSAiKSArIGlubGluZU1kKGxpKS50cmltKCkpCgkJCS5qb2luKCJcbiIpOwoJfQoJaWYgKHRhZyA9PT0gIkZJR1VSRSIpIHsKCQljb25zdCBpbWcgPSBlbC5xdWVyeVNlbGVjdG9yKCJpbWciKTsKCQljb25zdCBjYXB0aW9uID0gZWwucXVlcnlTZWxlY3RvcigiZmlnY2FwdGlvbiIpOwoJCXJldHVybiBgIVske2ltZz8uYWx0ID8/ICIifV0oJHtpbWc/LnNyYyA/PyAiIn0pYCArIChjYXB0aW9uID8gYFxuXG4qJHtpbmxpbmVNZChjYXB0aW9uKS50cmltKCl9KmAgOiAiIik7Cgl9CglpZiAoZWwuY2xhc3NMaXN0LmNvbnRhaW5zKCJjb2RlIikpIHJldHVybiBjb2RlTWQoZWwpOwoJaWYgKHRhZyA9PT0gIkRFVEFJTFMiKSB7CgkJY29uc3Qgc3VtbWFyeSA9IGVsLnF1ZXJ5U2VsZWN0b3IoInN1bW1hcnkiKT8udGV4dENvbnRlbnQ/LnRyaW0oKSA/PyAiIjsKCQljb25zdCBjb2RlID0gZWwucXVlcnlTZWxlY3RvcigiLmNvZGUiKTsKCQlyZXR1cm4gYCoqJHtzdW1tYXJ5fSoqXG5cbmAgKyAoY29kZSA/IGNvZGVNZChjb2RlKSA6ICIiKTsKCX0KCWlmIChlbC5jbGFzc0xpc3QuY29udGFpbnMoInRhYmxlIikpIHsKCQljb25zdCByb3dzID0gQXJyYXkuZnJvbShlbC5xdWVyeVNlbGVjdG9yQWxsKCJ0ciIpKS5tYXAoKHRyOiBFbGVtZW50KSA9PgoJCQkifCAiICsgQXJyYXkuZnJvbSh0ci5jaGlsZHJlbikubWFwKChjOiBFbGVtZW50KSA9PiBpbmxpbmVNZChjKS50cmltKCkucmVwbGFjZSgvXHwvZywgIlxcfCIpKS5qb2luKCIgfCAiKSArICIgfCIsCgkJKTsKCQlpZiAocm93cy5sZW5ndGggPT09IDApIHJldHVybiAiIjsKCQljb25zdCBjb2xzID0gZWwucXVlcnlTZWxlY3RvckFsbCgidHIiKVswXS5jaGlsZHJlbi5sZW5ndGg7CgkJcm93cy5zcGxpY2UoMSwgMCwgInwiICsgIiAtLS0gfCIucmVwZWF0KGNvbHMpKTsKCQlyZXR1cm4gcm93cy5qb2luKCJcbiIpOwoJfQoJaWYgKHRhZyA9PT0gIkhFQURFUiIgfHwgdGFnID09PSAiRElWIikgcmV0dXJuIEFycmF5LmZyb20oZWwuY2hpbGRyZW4pLm1hcChibG9ja01kKS5maWx0ZXIoQm9vbGVhbikuam9pbigiXG5cbiIpOwoJcmV0dXJuICIiOwp9Cgpjb25zdCBhcnRpY2xlTWFya2Rvd24gPSAoKTogc3RyaW5nID0+IEFycmF5LmZyb20oYXJ0aWNsZS5jaGlsZHJlbikubWFwKGJsb2NrTWQpLmZpbHRlcihCb29sZWFuKS5qb2luKCJcblxuIikgKyAiXG4iOwoKYXN5bmMgZnVuY3Rpb24gY29weVRleHQodGV4dDogc3RyaW5nKTogUHJvbWlzZTxib29sZWFuPiB7Cgl0cnkgewoJCWF3YWl0IG5hdmlnYXRvci5jbGlwYm9hcmQud3JpdGVUZXh0KHRleHQpOwoJCXJldHVybiB0cnVlOwoJfSBjYXRjaCB7CgkJLy8gdGhlIHdvcmxkIHJ1bnMgaW4gYSBzYW5kYm94ZWQgZnJhbWU7IGZhbGwgYmFjayB0byBhIHRlbXBvcmFyeSB0ZXh0YXJlYQoJCWNvbnN0IGFyZWEgPSBkb2N1bWVudC5jcmVhdGVFbGVtZW50KCJ0ZXh0YXJlYSIpOwoJCWFyZWEudmFsdWUgPSB0ZXh0OwoJCWFyZWEuc2V0QXR0cmlidXRlKCJyZWFkb25seSIsICIiKTsKCQlhcmVhLmNsYXNzTmFtZSA9ICJpbXAtY29weS1idWZmZXIiOwoJCWRvY3VtZW50LmJvZHkuYXBwZW5kQ2hpbGQoYXJlYSk7CgkJYXJlYS5zZWxlY3QoKTsKCQljb25zdCBvayA9IGRvY3VtZW50LmV4ZWNDb21tYW5kKCJjb3B5Iik7CgkJYXJlYS5yZW1vdmUoKTsKCQlyZXR1cm4gb2s7Cgl9Cn0KCmNvbnN0IGNvcHlTdGF0ZSA9IHZhbi5zdGF0ZTwiaWRsZSIgfCAiZG9uZSIgfCAiZmFpbGVkIj4oImlkbGUiKTsKY29uc3QgY29weUJ1dHRvbiA9IGJ1dHRvbigKCXsKCQljbGFzczogImltcC1jb3B5IiwKCQkiZGF0YS1zdGF0ZSI6IGNvcHlTdGF0ZSwKCQlvbm1vdXNlZG93bjogbm9Gb2N1cywKCQlvbmNsaWNrOiBhc3luYyAoKSA9PiB7CgkJCWNvcHlTdGF0ZS52YWwgPSAoYXdhaXQgY29weVRleHQoYXJ0aWNsZU1hcmtkb3duKCkpKSA/ICJkb25lIiA6ICJmYWlsZWQiOwoJCQl3aW5kb3cuc2V0VGltZW91dCgoKSA9PiB7CgkJCQljb3B5U3RhdGUudmFsID0gImlkbGUiOwoJCQl9LCAxODAwKTsKCQl9LAoJfSwKCSgpID0+IChjb3B5U3RhdGUudmFsID09PSAiZG9uZSIgPyAiQ29waWVkIiA6IGNvcHlTdGF0ZS52YWwgPT09ICJmYWlsZWQiID8gIkNvcHkgZmFpbGVkIiA6ICJDb3B5IGFzIE1hcmtkb3duIiksCik7CmFydGljbGUucXVlcnlTZWxlY3RvcigiLmRvYy1oZWFkIik/LmFwcGVuZChjb3B5QnV0dG9uKTsKCmNvbnN0IGludGVybmFscyA9IGludGVybmFsc01vZHVsZS5tb3VudCh7CglibGVuZCwKCXBhcmFsbGF4LAoJc3RyaXBzLAoJbWVzaFJlZiwKCXRhcmdldDogKCkgPT4gcGFyYWxsYXhPYmogPz8gaW1wb3N0b3JPYmosCgltZXNoVHJpYW5nbGVzOiAoKSA9PiByZWFsVHJpYW5nbGVzLAp9KTsKCm1vZHVsZXMuaHRtbC5hcHBlbmQoCglkaXYoeyBjbGFzczogImltcC11aSIsICJkYXRhLXNoZWV0IjogKCkgPT4gKHNoZWV0T3Blbi52YWwgPyAib3BlbiIgOiAiY2xvc2VkIikgfSwgY29udHJvbHNCYXIsIGludGVybmFscy5lbGVtZW50LCBhcnRpY2xlLCBzaGVldFRvZ2dsZSksCik7Cg==