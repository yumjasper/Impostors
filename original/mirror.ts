// CPU mirror of /Impostor/ImpostorStripsParallax (and of ImpostorStrips when parallax is off), for the
// Internals panels. Same frame pick and weights, same strip bounds, same virtual frame projection and
// one-step depth parallax, same alpha test as the material (0.5), read from the same baked atlases and
// impostorData.json. Every panel draws from one View built here per update, so they all show one moment.
// Vectors are plain [x, y, z] tuples in the impostor's object space (three.js, y up).

                                     
                     
              
                
                                  
                            
                      
  
                                                                                         
                                      
                                                                          
                           
                                              
                                                         
                                          
           
                                                                          
                                                                
                                                                         
                                                             
  
              
              
                   
                           
                                
                    
  
                   
              
                                                       
                                                                                        
                                                                     
                                                                                 
  

const data = require("/Impostor/impostorData.json")                ;
const ALBEDO_PATH = "/Impostor/impostor_albedo_alpha.webp";
const NORMAL_DEPTH_PATH = "/Impostor/impostor_normal_depth_dilated.webp";

const G = data.grid;
const G1 = G - 1;
const R = data.radius;
const MARGIN = 1 / 32;
const ALPHA_TEST = 0.5;
const MIN_WEIGHT = 0.005;
const Y       = [0, 1, 0];
// frame A, B, C
const FRAME_COLORS         = [
	[127, 119, 221],
	[46, 178, 132],
	[222, 104, 62],
];

const dot = (a      , b      )         => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a      , b      )       => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const normalize = (v      )       => {
	const l = Math.hypot(v[0], v[1], v[2]) || 1;
	return [v[0] / l, v[1] / l, v[2] / l];
};
const clamp = (x        , lo        , hi        )         => Math.min(hi, Math.max(lo, x));

// hemi-octahedral decode of grid point (i, j), Blender (z up) -> three (y up)
function frameDir(i        , j        )       {
	const ex = (i / G1) * 2 - 1;
	const ey = (j / G1) * 2 - 1;
	const px = (ex + ey) * 0.5;
	const py = (ex - ey) * 0.5;
	const fb = normalize([px, py, 1 - Math.abs(px) - Math.abs(py)]);
	return [fb[0], fb[2], -fb[1]];
}

function makeFrame(i        , j        , w        )        {
	const f = frameDir(i, j);
	const r = normalize(cross(Y, f));
	return { i, j, w, fid: j * G + i, f, r, u: cross(f, r) };
}

// grid position of a direction and the frames the shader blends for it
function pick(d      , blend         )                                              {
	const bx = d[0];
	const by = -d[2];
	const bz = Math.max(d[1], 0);
	const s = Math.abs(bx) + Math.abs(by) + bz;
	const px = bx / s;
	const py = by / s;
	const grid                   = [((px + py) * 0.5 + 0.5) * G1, ((px - py) * 0.5 + 0.5) * G1];
	if (!blend) {
		const n = grid.map((g        ) => clamp(Math.round(g), 0, G1));
		return { grid, frames: [makeFrame(n[0], n[1], 1)] };
	}
	const i0 = clamp(Math.floor(grid[0]), 0, G1 - 1);
	const j0 = clamp(Math.floor(grid[1]), 0, G1 - 1);
	const fx = clamp(grid[0] - i0, 0, 1);
	const fy = clamp(grid[1] - j0, 0, 1);
	const right = fx > fy;
	const frames = [
		makeFrame(i0, j0, 1 - Math.max(fx, fy)),
		makeFrame(i0 + (right ? 1 : 0), j0 + (right ? 0 : 1), Math.abs(fx - fy)),
		makeFrame(i0 + 1, j0 + 1, Math.min(fx, fy)),
	];
	frames.sort((a       , b       ) => b.w - a.w);
	return { grid, frames };
}

// strip bounds per row: union over the frames of (row bounds widened by roll) ∩ (silhouette circle chord)
function stripRows(d      , rightC      , frames         )           {
	const nibble = (word        , row        )         => (word >>> (row * 4)) & 15;
	const packedRow = (fid        , row        )                   => {
		const qMin = nibble(data.packed[fid][0], row);
		const qMax = nibble(data.packed[fid][1], row);
		return qMin === 15 && qMax === 0 ? [1, 0] : [qMin / 32, (qMax + 17) / 32];
	};
	const rows           = [];
	for (let row = 0; row < 8; row++) {
		const rowDist = Math.max(0, row / 8 - 0.5, -((row + 1) / 8 - 0.5));
		let lo = 1;
		let hi = 0;
		for (const fr of frames) {
			const t = dot(fr.r, d);
			const rkC = normalize([
				fr.r[0] - d[0] * t + rightC[0] * 1e-4,
				fr.r[1] - d[1] * t + rightC[1] * 1e-4,
				fr.r[2] - d[2] * t + rightC[2] * 1e-4,
			]);
			const c = dot(rkC, rightC);
			const sinRoll = Math.sqrt(Math.max(1 - c * c, 0));
			const own = packedRow(fr.fid, row);
			let set = own;
			if (sinRoll > 0.01) {
				const a = packedRow(fr.fid, Math.max(row - 1, 0));
				const b = packedRow(fr.fid, Math.min(row + 1, 7));
				set = [Math.min(own[0], a[0], b[0]), Math.max(own[1], a[1], b[1])];
			}
			let band                   = set[0] > set[1] ? set : [set[0] - 0.5 * sinRoll, set[1] + 0.5 * sinRoll];
			if (sinRoll > 0.24) band = [0, 1];
			const rs = data.silhouette[fr.fid];
			const half = Math.sqrt(Math.max(rs * rs - rowDist * rowDist, 0));
			const circle                   = rs > rowDist ? [0.5 - half, 0.5 + half] : [1, 0];
			lo = Math.min(lo, Math.max(band[0], circle[0]));
			hi = Math.max(hi, Math.min(band[1], circle[1]));
		}
		lo -= MARGIN;
		hi += MARGIN;
		rows.push(lo > hi ? null : [clamp(lo, 0, 1), clamp(hi, 0, 1)]);
	}
	return rows;
}

function makeView(cam      , options             )       {
	const d = normalize(cam);
	const rightC = normalize(cross(Y, [d[0] + 1e-4, d[1], d[2]]));
	const upC = cross(d, rightC);
	const { grid, frames } = pick(d, options.blend);
	const rows = options.strips
		? stripRows(d, rightC, frames)
		: Array.from({ length: 8 }, ()         => [0, 1]);
	const quadArea = rows.reduce((sum        , b        ) => sum + (b ? (b[1] - b[0]) / 8 : 0), 0);
	return { ...options, cam, d, rightC, upC, grid, frames, rows, quadArea };
}

// bilinear fetch of one frame of an atlas; rows of the image are top-down, frame rows bottom-up
function sample(tex                   , atlas       , fr       , u        , v        , out          , first        , count        )       {
	const W = atlas.size;
	const x = ((fr.i + clamp(u, 0.002, 0.998)) / G) * W - 0.5;
	const y = ((fr.j + clamp(v, 0.002, 0.998)) / G) * W - 0.5;
	const x0 = Math.floor(x);
	const y0 = Math.floor(y);
	const fx = x - x0;
	const fy = y - y0;
	const xa = clamp(x0, 0, W - 1);
	const xb = clamp(x0 + 1, 0, W - 1);
	const ra = W - 1 - clamp(y0, 0, W - 1);
	const rb = W - 1 - clamp(y0 + 1, 0, W - 1);
	const i00 = (ra * W + xa) * 4;
	const i10 = (ra * W + xb) * 4;
	const i01 = (rb * W + xa) * 4;
	const i11 = (rb * W + xb) * 4;
	const w00 = (1 - fx) * (1 - fy);
	const w10 = fx * (1 - fy);
	const w01 = (1 - fx) * fy;
	const w11 = fx * fy;
	for (let c = first; c < first + count; c++) {
		out[c] = (tex[i00 + c] * w00 + tex[i10 + c] * w10 + tex[i01 + c] * w01 + tex[i11 + c] * w11) / 255;
	}
}

// where quad point (qx, qy) lands in a frame: [u0, v0] on the flat frame plane, [u, v] after the depth step.
// Without parallax the ray is parallel to d (ImpostorStrips); with it, it comes from the camera (dv).
const depthTmp = [0, 0, 0, 0];
function project(view      , atlas       , fr       , qx        , qy        , out          )           {
	const sx = (qx * 2 - 1) * R;
	const sy = (qy * 2 - 1) * R;
	const P       = [
		view.rightC[0] * sx + view.upC[0] * sy,
		view.rightC[1] * sx + view.upC[1] * sy,
		view.rightC[2] * sx + view.upC[2] * sy,
	];
	const dv = view.parallax ? normalize([view.cam[0] - P[0], view.cam[1] - P[1], view.cam[2] - P[2]]) : view.d;
	const den = Math.max(dot(dv, fr.f), 0.05);
	const t = dot(P, fr.f) / den;
	const Pk       = [P[0] - dv[0] * t, P[1] - dv[1] * t, P[2] - dv[2] * t];
	const u0 = dot(Pk, fr.r) / (2 * R) + 0.5;
	const v0 = dot(Pk, fr.u) / (2 * R) + 0.5;
	out[0] = u0;
	out[1] = v0;
	out[2] = u0;
	out[3] = v0;
	if (view.parallax) {
		sample(atlas.normalDepth, atlas, fr, u0, v0, depthTmp, 3, 1);
		const h = 0.5 - depthTmp[3];
		out[2] = u0 + (dot(dv, fr.r) / den) * h;
		out[3] = v0 + (dot(dv, fr.u) / den) * h;
	}
	return out;
}

// the impostor quad as the GPU draws it (strips, 3-frame blend, alpha test), plus per-frame coverage
function renderQuad(view      , atlas       , size        )             {
	const color = new ImageData(size, size);
	const cover = new ImageData(size, size);
	const active = view.frames.filter((fr       ) => fr.w > MIN_WEIGHT);
	const q = [0, 0, 0, 0];
	const c = [0, 0, 0, 0];
	let passed = 0;
	let any = 0;
	let all = 0;
	for (let y = 0; y < size; y++) {
		const qy = (y + 0.5) / size;
		const bounds = view.rows[Math.min(7, Math.floor(qy * 8))];
		for (let x = 0; x < size; x++) {
			const qx = (x + 0.5) / size;
			if (!bounds || qx < bounds[0] || qx > bounds[1]) continue;
			const o = ((size - 1 - y) * size + x) * 4;
			let a = 0;
			let r = 0;
			let g = 0;
			let b = 0;
			let covered = 0;
			for (let k = 0; k < active.length; k++) {
				const fr = active[k];
				project(view, atlas, fr, qx, qy, q);
				const inside = q[2] >= 0 && q[2] <= 1 && q[3] >= 0 && q[3] <= 1;
				if (!inside) continue;
				sample(atlas.albedo, atlas, fr, q[2], q[3], c, 0, 4);
				const aw = c[3] * fr.w;
				a += aw;
				r += c[0] * aw;
				g += c[1] * aw;
				b += c[2] * aw;
				if (c[3] >= ALPHA_TEST) {
					covered++;
					const col = FRAME_COLORS[view.frames.indexOf(fr)];
					cover.data[o] += col[0];
					cover.data[o + 1] += col[1];
					cover.data[o + 2] += col[2];
				}
			}
			if (covered > 0) {
				cover.data[o + 3] = 255;
				any++;
				if (covered === active.length) all++;
			}
			if (a >= ALPHA_TEST) {
				color.data[o] = (r / a) * 255;
				color.data[o + 1] = (g / a) * 255;
				color.data[o + 2] = (b / a) * 255;
				color.data[o + 3] = 255;
				passed++;
			}
		}
	}
	return { size, color, cover, filled: passed / (size * size), overlap: any > 0 ? all / any : 0 };
}

async function loadRGBA(path        )                                                             {
	const blob = await (await fetch(getUrl(path))).blob();
	const image = await createImageBitmap(blob, { premultiplyAlpha: "none", colorSpaceConversion: "none" });
	const canvas = new OffscreenCanvas(image.width, image.height);
	const g = canvas.getContext("2d")                                     ;
	g.drawImage(image, 0, 0);
	return { image, pixels: g.getImageData(0, 0, image.width, image.height).data };
}

async function loadAtlas()                 {
	const [albedo, normalDepth] = await Promise.all([loadRGBA(ALBEDO_PATH), loadRGBA(NORMAL_DEPTH_PATH)]);
	return {
		size: albedo.image.width,
		frameSize: albedo.image.width / G,
		albedo: albedo.pixels,
		normalDepth: normalDepth.pixels,
		image: albedo.image,
	};
}

output = { G, G1, FRAME_COLORS, ALPHA_TEST, frameDir, makeView, project, renderQuad, loadAtlas };

//# kvy-ts-source=Ly8gQ1BVIG1pcnJvciBvZiAvSW1wb3N0b3IvSW1wb3N0b3JTdHJpcHNQYXJhbGxheCAoYW5kIG9mIEltcG9zdG9yU3RyaXBzIHdoZW4gcGFyYWxsYXggaXMgb2ZmKSwgZm9yIHRoZQovLyBJbnRlcm5hbHMgcGFuZWxzLiBTYW1lIGZyYW1lIHBpY2sgYW5kIHdlaWdodHMsIHNhbWUgc3RyaXAgYm91bmRzLCBzYW1lIHZpcnR1YWwgZnJhbWUgcHJvamVjdGlvbiBhbmQKLy8gb25lLXN0ZXAgZGVwdGggcGFyYWxsYXgsIHNhbWUgYWxwaGEgdGVzdCBhcyB0aGUgbWF0ZXJpYWwgKDAuNSksIHJlYWQgZnJvbSB0aGUgc2FtZSBiYWtlZCBhdGxhc2VzIGFuZAovLyBpbXBvc3RvckRhdGEuanNvbi4gRXZlcnkgcGFuZWwgZHJhd3MgZnJvbSBvbmUgVmlldyBidWlsdCBoZXJlIHBlciB1cGRhdGUsIHNvIHRoZXkgYWxsIHNob3cgb25lIG1vbWVudC4KLy8gVmVjdG9ycyBhcmUgcGxhaW4gW3gsIHksIHpdIHR1cGxlcyBpbiB0aGUgaW1wb3N0b3IncyBvYmplY3Qgc3BhY2UgKHRocmVlLmpzLCB5IHVwKS4KCnR5cGUgVmVjMyA9IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXTsKdHlwZSBJbXBvc3RvckRhdGEgPSB7CglncmlkOiBudW1iZXI7CglyYWRpdXM6IG51bWJlcjsKCWNlbnRlcjogW251bWJlciwgbnVtYmVyLCBudW1iZXJdOwoJcGFja2VkOiBbbnVtYmVyLCBudW1iZXJdW107CglzaWxob3VldHRlOiBudW1iZXJbXTsKfTsKdHlwZSBGcmFtZSA9IHsgaTogbnVtYmVyOyBqOiBudW1iZXI7IHc6IG51bWJlcjsgZmlkOiBudW1iZXI7IGY6IFZlYzM7IHI6IFZlYzM7IHU6IFZlYzMgfTsKdHlwZSBCb3VuZHMgPSBbbnVtYmVyLCBudW1iZXJdIHwgbnVsbDsKdHlwZSBWaWV3T3B0aW9ucyA9IHsgYmxlbmQ6IGJvb2xlYW47IHBhcmFsbGF4OiBib29sZWFuOyBzdHJpcHM6IGJvb2xlYW4gfTsKdHlwZSBWaWV3ID0gVmlld09wdGlvbnMgJiB7CgljYW06IFZlYzM7IC8vIGNhbWVyYSBwb3NpdGlvbiBpbiBvYmplY3Qgc3BhY2UKCWQ6IFZlYzM7IC8vIHVuaXQgZGlyZWN0aW9uIGZyb20gdGhlIGNlbnRlciB0byB0aGUgY2FtZXJhCglyaWdodEM6IFZlYzM7IC8vIGNhbWVyYS1mYWNpbmcgcXVhZCBiYXNpcwoJdXBDOiBWZWMzOwoJZ3JpZDogW251bWJlciwgbnVtYmVyXTsgLy8gY29udGludW91cyBwb3NpdGlvbiBvZiBkIG9uIHRoZSA4eDggZnJhbWUgZ3JpZAoJZnJhbWVzOiBGcmFtZVtdOyAvLyBoZWF2aWVzdCBmaXJzdDsgb25lIGZyYW1lIHdoZW4gYmxlbmQgaXMgb2ZmCglyb3dzOiBCb3VuZHNbXTsgLy8gc3RyaXAgYm91bmRzIHBlciByb3cgKHF1YWQgeCwgMC4uMSksIG51bGwgPSBlbXB0eSByb3cKCXF1YWRBcmVhOiBudW1iZXI7IC8vIHNoYXJlIG9mIHRoZSBmdWxsIHF1YWQgdGhlIHN0cmlwcyBjb3Zlcgp9Owp0eXBlIEF0bGFzID0gewoJc2l6ZTogbnVtYmVyOwoJZnJhbWVTaXplOiBudW1iZXI7CglhbGJlZG86IFVpbnQ4Q2xhbXBlZEFycmF5OwoJbm9ybWFsRGVwdGg6IFVpbnQ4Q2xhbXBlZEFycmF5OwoJaW1hZ2U6IEltYWdlQml0bWFwOwp9Owp0eXBlIFF1YWRSZW5kZXIgPSB7CglzaXplOiBudW1iZXI7Cgljb2xvcjogSW1hZ2VEYXRhOyAvLyB0aGUgaW1wb3N0b3IgYWZ0ZXIgdGhlIGFscGhhIHRlc3QKCWNvdmVyOiBJbWFnZURhdGE7IC8vIGVhY2ggYWN0aXZlIGZyYW1lJ3Mgb3duIGFscGhhLXRlc3RlZCBjb3ZlcmFnZSwgaW4gaXRzIGNvbG9yLCBhZGRlZAoJZmlsbGVkOiBudW1iZXI7IC8vIHNoYXJlIG9mIHRoZSBmdWxsIHF1YWQgdGhhdCBwYXNzZXMgdGhlIGFscGhhIHRlc3QKCW92ZXJsYXA6IG51bWJlcjsgLy8gcGl4ZWxzIGNvdmVyZWQgYnkgZXZlcnkgYWN0aXZlIGZyYW1lIC8gcGl4ZWxzIGNvdmVyZWQgYnkgYW55Cn07Cgpjb25zdCBkYXRhID0gcmVxdWlyZSgiL0ltcG9zdG9yL2ltcG9zdG9yRGF0YS5qc29uIikgYXMgSW1wb3N0b3JEYXRhOwpjb25zdCBBTEJFRE9fUEFUSCA9ICIvSW1wb3N0b3IvaW1wb3N0b3JfYWxiZWRvX2FscGhhLndlYnAiOwpjb25zdCBOT1JNQUxfREVQVEhfUEFUSCA9ICIvSW1wb3N0b3IvaW1wb3N0b3Jfbm9ybWFsX2RlcHRoX2RpbGF0ZWQud2VicCI7Cgpjb25zdCBHID0gZGF0YS5ncmlkOwpjb25zdCBHMSA9IEcgLSAxOwpjb25zdCBSID0gZGF0YS5yYWRpdXM7CmNvbnN0IE1BUkdJTiA9IDEgLyAzMjsKY29uc3QgQUxQSEFfVEVTVCA9IDAuNTsKY29uc3QgTUlOX1dFSUdIVCA9IDAuMDA1Owpjb25zdCBZOiBWZWMzID0gWzAsIDEsIDBdOwovLyBmcmFtZSBBLCBCLCBDCmNvbnN0IEZSQU1FX0NPTE9SUzogVmVjM1tdID0gWwoJWzEyNywgMTE5LCAyMjFdLAoJWzQ2LCAxNzgsIDEzMl0sCglbMjIyLCAxMDQsIDYyXSwKXTsKCmNvbnN0IGRvdCA9IChhOiBWZWMzLCBiOiBWZWMzKTogbnVtYmVyID0+IGFbMF0gKiBiWzBdICsgYVsxXSAqIGJbMV0gKyBhWzJdICogYlsyXTsKY29uc3QgY3Jvc3MgPSAoYTogVmVjMywgYjogVmVjMyk6IFZlYzMgPT4gW2FbMV0gKiBiWzJdIC0gYVsyXSAqIGJbMV0sIGFbMl0gKiBiWzBdIC0gYVswXSAqIGJbMl0sIGFbMF0gKiBiWzFdIC0gYVsxXSAqIGJbMF1dOwpjb25zdCBub3JtYWxpemUgPSAodjogVmVjMyk6IFZlYzMgPT4gewoJY29uc3QgbCA9IE1hdGguaHlwb3QodlswXSwgdlsxXSwgdlsyXSkgfHwgMTsKCXJldHVybiBbdlswXSAvIGwsIHZbMV0gLyBsLCB2WzJdIC8gbF07Cn07CmNvbnN0IGNsYW1wID0gKHg6IG51bWJlciwgbG86IG51bWJlciwgaGk6IG51bWJlcik6IG51bWJlciA9PiBNYXRoLm1pbihoaSwgTWF0aC5tYXgobG8sIHgpKTsKCi8vIGhlbWktb2N0YWhlZHJhbCBkZWNvZGUgb2YgZ3JpZCBwb2ludCAoaSwgaiksIEJsZW5kZXIgKHogdXApIC0+IHRocmVlICh5IHVwKQpmdW5jdGlvbiBmcmFtZURpcihpOiBudW1iZXIsIGo6IG51bWJlcik6IFZlYzMgewoJY29uc3QgZXggPSAoaSAvIEcxKSAqIDIgLSAxOwoJY29uc3QgZXkgPSAoaiAvIEcxKSAqIDIgLSAxOwoJY29uc3QgcHggPSAoZXggKyBleSkgKiAwLjU7Cgljb25zdCBweSA9IChleCAtIGV5KSAqIDAuNTsKCWNvbnN0IGZiID0gbm9ybWFsaXplKFtweCwgcHksIDEgLSBNYXRoLmFicyhweCkgLSBNYXRoLmFicyhweSldKTsKCXJldHVybiBbZmJbMF0sIGZiWzJdLCAtZmJbMV1dOwp9CgpmdW5jdGlvbiBtYWtlRnJhbWUoaTogbnVtYmVyLCBqOiBudW1iZXIsIHc6IG51bWJlcik6IEZyYW1lIHsKCWNvbnN0IGYgPSBmcmFtZURpcihpLCBqKTsKCWNvbnN0IHIgPSBub3JtYWxpemUoY3Jvc3MoWSwgZikpOwoJcmV0dXJuIHsgaSwgaiwgdywgZmlkOiBqICogRyArIGksIGYsIHIsIHU6IGNyb3NzKGYsIHIpIH07Cn0KCi8vIGdyaWQgcG9zaXRpb24gb2YgYSBkaXJlY3Rpb24gYW5kIHRoZSBmcmFtZXMgdGhlIHNoYWRlciBibGVuZHMgZm9yIGl0CmZ1bmN0aW9uIHBpY2soZDogVmVjMywgYmxlbmQ6IGJvb2xlYW4pOiB7IGdyaWQ6IFtudW1iZXIsIG51bWJlcl07IGZyYW1lczogRnJhbWVbXSB9IHsKCWNvbnN0IGJ4ID0gZFswXTsKCWNvbnN0IGJ5ID0gLWRbMl07Cgljb25zdCBieiA9IE1hdGgubWF4KGRbMV0sIDApOwoJY29uc3QgcyA9IE1hdGguYWJzKGJ4KSArIE1hdGguYWJzKGJ5KSArIGJ6OwoJY29uc3QgcHggPSBieCAvIHM7Cgljb25zdCBweSA9IGJ5IC8gczsKCWNvbnN0IGdyaWQ6IFtudW1iZXIsIG51bWJlcl0gPSBbKChweCArIHB5KSAqIDAuNSArIDAuNSkgKiBHMSwgKChweCAtIHB5KSAqIDAuNSArIDAuNSkgKiBHMV07CglpZiAoIWJsZW5kKSB7CgkJY29uc3QgbiA9IGdyaWQubWFwKChnOiBudW1iZXIpID0+IGNsYW1wKE1hdGgucm91bmQoZyksIDAsIEcxKSk7CgkJcmV0dXJuIHsgZ3JpZCwgZnJhbWVzOiBbbWFrZUZyYW1lKG5bMF0sIG5bMV0sIDEpXSB9OwoJfQoJY29uc3QgaTAgPSBjbGFtcChNYXRoLmZsb29yKGdyaWRbMF0pLCAwLCBHMSAtIDEpOwoJY29uc3QgajAgPSBjbGFtcChNYXRoLmZsb29yKGdyaWRbMV0pLCAwLCBHMSAtIDEpOwoJY29uc3QgZnggPSBjbGFtcChncmlkWzBdIC0gaTAsIDAsIDEpOwoJY29uc3QgZnkgPSBjbGFtcChncmlkWzFdIC0gajAsIDAsIDEpOwoJY29uc3QgcmlnaHQgPSBmeCA+IGZ5OwoJY29uc3QgZnJhbWVzID0gWwoJCW1ha2VGcmFtZShpMCwgajAsIDEgLSBNYXRoLm1heChmeCwgZnkpKSwKCQltYWtlRnJhbWUoaTAgKyAocmlnaHQgPyAxIDogMCksIGowICsgKHJpZ2h0ID8gMCA6IDEpLCBNYXRoLmFicyhmeCAtIGZ5KSksCgkJbWFrZUZyYW1lKGkwICsgMSwgajAgKyAxLCBNYXRoLm1pbihmeCwgZnkpKSwKCV07CglmcmFtZXMuc29ydCgoYTogRnJhbWUsIGI6IEZyYW1lKSA9PiBiLncgLSBhLncpOwoJcmV0dXJuIHsgZ3JpZCwgZnJhbWVzIH07Cn0KCi8vIHN0cmlwIGJvdW5kcyBwZXIgcm93OiB1bmlvbiBvdmVyIHRoZSBmcmFtZXMgb2YgKHJvdyBib3VuZHMgd2lkZW5lZCBieSByb2xsKSDiiKkgKHNpbGhvdWV0dGUgY2lyY2xlIGNob3JkKQpmdW5jdGlvbiBzdHJpcFJvd3MoZDogVmVjMywgcmlnaHRDOiBWZWMzLCBmcmFtZXM6IEZyYW1lW10pOiBCb3VuZHNbXSB7Cgljb25zdCBuaWJibGUgPSAod29yZDogbnVtYmVyLCByb3c6IG51bWJlcik6IG51bWJlciA9PiAod29yZCA+Pj4gKHJvdyAqIDQpKSAmIDE1OwoJY29uc3QgcGFja2VkUm93ID0gKGZpZDogbnVtYmVyLCByb3c6IG51bWJlcik6IFtudW1iZXIsIG51bWJlcl0gPT4gewoJCWNvbnN0IHFNaW4gPSBuaWJibGUoZGF0YS5wYWNrZWRbZmlkXVswXSwgcm93KTsKCQljb25zdCBxTWF4ID0gbmliYmxlKGRhdGEucGFja2VkW2ZpZF1bMV0sIHJvdyk7CgkJcmV0dXJuIHFNaW4gPT09IDE1ICYmIHFNYXggPT09IDAgPyBbMSwgMF0gOiBbcU1pbiAvIDMyLCAocU1heCArIDE3KSAvIDMyXTsKCX07Cgljb25zdCByb3dzOiBCb3VuZHNbXSA9IFtdOwoJZm9yIChsZXQgcm93ID0gMDsgcm93IDwgODsgcm93KyspIHsKCQljb25zdCByb3dEaXN0ID0gTWF0aC5tYXgoMCwgcm93IC8gOCAtIDAuNSwgLSgocm93ICsgMSkgLyA4IC0gMC41KSk7CgkJbGV0IGxvID0gMTsKCQlsZXQgaGkgPSAwOwoJCWZvciAoY29uc3QgZnIgb2YgZnJhbWVzKSB7CgkJCWNvbnN0IHQgPSBkb3QoZnIuciwgZCk7CgkJCWNvbnN0IHJrQyA9IG5vcm1hbGl6ZShbCgkJCQlmci5yWzBdIC0gZFswXSAqIHQgKyByaWdodENbMF0gKiAxZS00LAoJCQkJZnIuclsxXSAtIGRbMV0gKiB0ICsgcmlnaHRDWzFdICogMWUtNCwKCQkJCWZyLnJbMl0gLSBkWzJdICogdCArIHJpZ2h0Q1syXSAqIDFlLTQsCgkJCV0pOwoJCQljb25zdCBjID0gZG90KHJrQywgcmlnaHRDKTsKCQkJY29uc3Qgc2luUm9sbCA9IE1hdGguc3FydChNYXRoLm1heCgxIC0gYyAqIGMsIDApKTsKCQkJY29uc3Qgb3duID0gcGFja2VkUm93KGZyLmZpZCwgcm93KTsKCQkJbGV0IHNldCA9IG93bjsKCQkJaWYgKHNpblJvbGwgPiAwLjAxKSB7CgkJCQljb25zdCBhID0gcGFja2VkUm93KGZyLmZpZCwgTWF0aC5tYXgocm93IC0gMSwgMCkpOwoJCQkJY29uc3QgYiA9IHBhY2tlZFJvdyhmci5maWQsIE1hdGgubWluKHJvdyArIDEsIDcpKTsKCQkJCXNldCA9IFtNYXRoLm1pbihvd25bMF0sIGFbMF0sIGJbMF0pLCBNYXRoLm1heChvd25bMV0sIGFbMV0sIGJbMV0pXTsKCQkJfQoJCQlsZXQgYmFuZDogW251bWJlciwgbnVtYmVyXSA9IHNldFswXSA+IHNldFsxXSA/IHNldCA6IFtzZXRbMF0gLSAwLjUgKiBzaW5Sb2xsLCBzZXRbMV0gKyAwLjUgKiBzaW5Sb2xsXTsKCQkJaWYgKHNpblJvbGwgPiAwLjI0KSBiYW5kID0gWzAsIDFdOwoJCQljb25zdCBycyA9IGRhdGEuc2lsaG91ZXR0ZVtmci5maWRdOwoJCQljb25zdCBoYWxmID0gTWF0aC5zcXJ0KE1hdGgubWF4KHJzICogcnMgLSByb3dEaXN0ICogcm93RGlzdCwgMCkpOwoJCQljb25zdCBjaXJjbGU6IFtudW1iZXIsIG51bWJlcl0gPSBycyA+IHJvd0Rpc3QgPyBbMC41IC0gaGFsZiwgMC41ICsgaGFsZl0gOiBbMSwgMF07CgkJCWxvID0gTWF0aC5taW4obG8sIE1hdGgubWF4KGJhbmRbMF0sIGNpcmNsZVswXSkpOwoJCQloaSA9IE1hdGgubWF4KGhpLCBNYXRoLm1pbihiYW5kWzFdLCBjaXJjbGVbMV0pKTsKCQl9CgkJbG8gLT0gTUFSR0lOOwoJCWhpICs9IE1BUkdJTjsKCQlyb3dzLnB1c2gobG8gPiBoaSA/IG51bGwgOiBbY2xhbXAobG8sIDAsIDEpLCBjbGFtcChoaSwgMCwgMSldKTsKCX0KCXJldHVybiByb3dzOwp9CgpmdW5jdGlvbiBtYWtlVmlldyhjYW06IFZlYzMsIG9wdGlvbnM6IFZpZXdPcHRpb25zKTogVmlldyB7Cgljb25zdCBkID0gbm9ybWFsaXplKGNhbSk7Cgljb25zdCByaWdodEMgPSBub3JtYWxpemUoY3Jvc3MoWSwgW2RbMF0gKyAxZS00LCBkWzFdLCBkWzJdXSkpOwoJY29uc3QgdXBDID0gY3Jvc3MoZCwgcmlnaHRDKTsKCWNvbnN0IHsgZ3JpZCwgZnJhbWVzIH0gPSBwaWNrKGQsIG9wdGlvbnMuYmxlbmQpOwoJY29uc3Qgcm93cyA9IG9wdGlvbnMuc3RyaXBzCgkJPyBzdHJpcFJvd3MoZCwgcmlnaHRDLCBmcmFtZXMpCgkJOiBBcnJheS5mcm9tKHsgbGVuZ3RoOiA4IH0sICgpOiBCb3VuZHMgPT4gWzAsIDFdKTsKCWNvbnN0IHF1YWRBcmVhID0gcm93cy5yZWR1Y2UoKHN1bTogbnVtYmVyLCBiOiBCb3VuZHMpID0+IHN1bSArIChiID8gKGJbMV0gLSBiWzBdKSAvIDggOiAwKSwgMCk7CglyZXR1cm4geyAuLi5vcHRpb25zLCBjYW0sIGQsIHJpZ2h0QywgdXBDLCBncmlkLCBmcmFtZXMsIHJvd3MsIHF1YWRBcmVhIH07Cn0KCi8vIGJpbGluZWFyIGZldGNoIG9mIG9uZSBmcmFtZSBvZiBhbiBhdGxhczsgcm93cyBvZiB0aGUgaW1hZ2UgYXJlIHRvcC1kb3duLCBmcmFtZSByb3dzIGJvdHRvbS11cApmdW5jdGlvbiBzYW1wbGUodGV4OiBVaW50OENsYW1wZWRBcnJheSwgYXRsYXM6IEF0bGFzLCBmcjogRnJhbWUsIHU6IG51bWJlciwgdjogbnVtYmVyLCBvdXQ6IG51bWJlcltdLCBmaXJzdDogbnVtYmVyLCBjb3VudDogbnVtYmVyKTogdm9pZCB7Cgljb25zdCBXID0gYXRsYXMuc2l6ZTsKCWNvbnN0IHggPSAoKGZyLmkgKyBjbGFtcCh1LCAwLjAwMiwgMC45OTgpKSAvIEcpICogVyAtIDAuNTsKCWNvbnN0IHkgPSAoKGZyLmogKyBjbGFtcCh2LCAwLjAwMiwgMC45OTgpKSAvIEcpICogVyAtIDAuNTsKCWNvbnN0IHgwID0gTWF0aC5mbG9vcih4KTsKCWNvbnN0IHkwID0gTWF0aC5mbG9vcih5KTsKCWNvbnN0IGZ4ID0geCAtIHgwOwoJY29uc3QgZnkgPSB5IC0geTA7Cgljb25zdCB4YSA9IGNsYW1wKHgwLCAwLCBXIC0gMSk7Cgljb25zdCB4YiA9IGNsYW1wKHgwICsgMSwgMCwgVyAtIDEpOwoJY29uc3QgcmEgPSBXIC0gMSAtIGNsYW1wKHkwLCAwLCBXIC0gMSk7Cgljb25zdCByYiA9IFcgLSAxIC0gY2xhbXAoeTAgKyAxLCAwLCBXIC0gMSk7Cgljb25zdCBpMDAgPSAocmEgKiBXICsgeGEpICogNDsKCWNvbnN0IGkxMCA9IChyYSAqIFcgKyB4YikgKiA0OwoJY29uc3QgaTAxID0gKHJiICogVyArIHhhKSAqIDQ7Cgljb25zdCBpMTEgPSAocmIgKiBXICsgeGIpICogNDsKCWNvbnN0IHcwMCA9ICgxIC0gZngpICogKDEgLSBmeSk7Cgljb25zdCB3MTAgPSBmeCAqICgxIC0gZnkpOwoJY29uc3QgdzAxID0gKDEgLSBmeCkgKiBmeTsKCWNvbnN0IHcxMSA9IGZ4ICogZnk7Cglmb3IgKGxldCBjID0gZmlyc3Q7IGMgPCBmaXJzdCArIGNvdW50OyBjKyspIHsKCQlvdXRbY10gPSAodGV4W2kwMCArIGNdICogdzAwICsgdGV4W2kxMCArIGNdICogdzEwICsgdGV4W2kwMSArIGNdICogdzAxICsgdGV4W2kxMSArIGNdICogdzExKSAvIDI1NTsKCX0KfQoKLy8gd2hlcmUgcXVhZCBwb2ludCAocXgsIHF5KSBsYW5kcyBpbiBhIGZyYW1lOiBbdTAsIHYwXSBvbiB0aGUgZmxhdCBmcmFtZSBwbGFuZSwgW3UsIHZdIGFmdGVyIHRoZSBkZXB0aCBzdGVwLgovLyBXaXRob3V0IHBhcmFsbGF4IHRoZSByYXkgaXMgcGFyYWxsZWwgdG8gZCAoSW1wb3N0b3JTdHJpcHMpOyB3aXRoIGl0LCBpdCBjb21lcyBmcm9tIHRoZSBjYW1lcmEgKGR2KS4KY29uc3QgZGVwdGhUbXAgPSBbMCwgMCwgMCwgMF07CmZ1bmN0aW9uIHByb2plY3QodmlldzogVmlldywgYXRsYXM6IEF0bGFzLCBmcjogRnJhbWUsIHF4OiBudW1iZXIsIHF5OiBudW1iZXIsIG91dDogbnVtYmVyW10pOiBudW1iZXJbXSB7Cgljb25zdCBzeCA9IChxeCAqIDIgLSAxKSAqIFI7Cgljb25zdCBzeSA9IChxeSAqIDIgLSAxKSAqIFI7Cgljb25zdCBQOiBWZWMzID0gWwoJCXZpZXcucmlnaHRDWzBdICogc3ggKyB2aWV3LnVwQ1swXSAqIHN5LAoJCXZpZXcucmlnaHRDWzFdICogc3ggKyB2aWV3LnVwQ1sxXSAqIHN5LAoJCXZpZXcucmlnaHRDWzJdICogc3ggKyB2aWV3LnVwQ1syXSAqIHN5LAoJXTsKCWNvbnN0IGR2ID0gdmlldy5wYXJhbGxheCA/IG5vcm1hbGl6ZShbdmlldy5jYW1bMF0gLSBQWzBdLCB2aWV3LmNhbVsxXSAtIFBbMV0sIHZpZXcuY2FtWzJdIC0gUFsyXV0pIDogdmlldy5kOwoJY29uc3QgZGVuID0gTWF0aC5tYXgoZG90KGR2LCBmci5mKSwgMC4wNSk7Cgljb25zdCB0ID0gZG90KFAsIGZyLmYpIC8gZGVuOwoJY29uc3QgUGs6IFZlYzMgPSBbUFswXSAtIGR2WzBdICogdCwgUFsxXSAtIGR2WzFdICogdCwgUFsyXSAtIGR2WzJdICogdF07Cgljb25zdCB1MCA9IGRvdChQaywgZnIucikgLyAoMiAqIFIpICsgMC41OwoJY29uc3QgdjAgPSBkb3QoUGssIGZyLnUpIC8gKDIgKiBSKSArIDAuNTsKCW91dFswXSA9IHUwOwoJb3V0WzFdID0gdjA7CglvdXRbMl0gPSB1MDsKCW91dFszXSA9IHYwOwoJaWYgKHZpZXcucGFyYWxsYXgpIHsKCQlzYW1wbGUoYXRsYXMubm9ybWFsRGVwdGgsIGF0bGFzLCBmciwgdTAsIHYwLCBkZXB0aFRtcCwgMywgMSk7CgkJY29uc3QgaCA9IDAuNSAtIGRlcHRoVG1wWzNdOwoJCW91dFsyXSA9IHUwICsgKGRvdChkdiwgZnIucikgLyBkZW4pICogaDsKCQlvdXRbM10gPSB2MCArIChkb3QoZHYsIGZyLnUpIC8gZGVuKSAqIGg7Cgl9CglyZXR1cm4gb3V0Owp9CgovLyB0aGUgaW1wb3N0b3IgcXVhZCBhcyB0aGUgR1BVIGRyYXdzIGl0IChzdHJpcHMsIDMtZnJhbWUgYmxlbmQsIGFscGhhIHRlc3QpLCBwbHVzIHBlci1mcmFtZSBjb3ZlcmFnZQpmdW5jdGlvbiByZW5kZXJRdWFkKHZpZXc6IFZpZXcsIGF0bGFzOiBBdGxhcywgc2l6ZTogbnVtYmVyKTogUXVhZFJlbmRlciB7Cgljb25zdCBjb2xvciA9IG5ldyBJbWFnZURhdGEoc2l6ZSwgc2l6ZSk7Cgljb25zdCBjb3ZlciA9IG5ldyBJbWFnZURhdGEoc2l6ZSwgc2l6ZSk7Cgljb25zdCBhY3RpdmUgPSB2aWV3LmZyYW1lcy5maWx0ZXIoKGZyOiBGcmFtZSkgPT4gZnIudyA+IE1JTl9XRUlHSFQpOwoJY29uc3QgcSA9IFswLCAwLCAwLCAwXTsKCWNvbnN0IGMgPSBbMCwgMCwgMCwgMF07CglsZXQgcGFzc2VkID0gMDsKCWxldCBhbnkgPSAwOwoJbGV0IGFsbCA9IDA7Cglmb3IgKGxldCB5ID0gMDsgeSA8IHNpemU7IHkrKykgewoJCWNvbnN0IHF5ID0gKHkgKyAwLjUpIC8gc2l6ZTsKCQljb25zdCBib3VuZHMgPSB2aWV3LnJvd3NbTWF0aC5taW4oNywgTWF0aC5mbG9vcihxeSAqIDgpKV07CgkJZm9yIChsZXQgeCA9IDA7IHggPCBzaXplOyB4KyspIHsKCQkJY29uc3QgcXggPSAoeCArIDAuNSkgLyBzaXplOwoJCQlpZiAoIWJvdW5kcyB8fCBxeCA8IGJvdW5kc1swXSB8fCBxeCA+IGJvdW5kc1sxXSkgY29udGludWU7CgkJCWNvbnN0IG8gPSAoKHNpemUgLSAxIC0geSkgKiBzaXplICsgeCkgKiA0OwoJCQlsZXQgYSA9IDA7CgkJCWxldCByID0gMDsKCQkJbGV0IGcgPSAwOwoJCQlsZXQgYiA9IDA7CgkJCWxldCBjb3ZlcmVkID0gMDsKCQkJZm9yIChsZXQgayA9IDA7IGsgPCBhY3RpdmUubGVuZ3RoOyBrKyspIHsKCQkJCWNvbnN0IGZyID0gYWN0aXZlW2tdOwoJCQkJcHJvamVjdCh2aWV3LCBhdGxhcywgZnIsIHF4LCBxeSwgcSk7CgkJCQljb25zdCBpbnNpZGUgPSBxWzJdID49IDAgJiYgcVsyXSA8PSAxICYmIHFbM10gPj0gMCAmJiBxWzNdIDw9IDE7CgkJCQlpZiAoIWluc2lkZSkgY29udGludWU7CgkJCQlzYW1wbGUoYXRsYXMuYWxiZWRvLCBhdGxhcywgZnIsIHFbMl0sIHFbM10sIGMsIDAsIDQpOwoJCQkJY29uc3QgYXcgPSBjWzNdICogZnIudzsKCQkJCWEgKz0gYXc7CgkJCQlyICs9IGNbMF0gKiBhdzsKCQkJCWcgKz0gY1sxXSAqIGF3OwoJCQkJYiArPSBjWzJdICogYXc7CgkJCQlpZiAoY1szXSA+PSBBTFBIQV9URVNUKSB7CgkJCQkJY292ZXJlZCsrOwoJCQkJCWNvbnN0IGNvbCA9IEZSQU1FX0NPTE9SU1t2aWV3LmZyYW1lcy5pbmRleE9mKGZyKV07CgkJCQkJY292ZXIuZGF0YVtvXSArPSBjb2xbMF07CgkJCQkJY292ZXIuZGF0YVtvICsgMV0gKz0gY29sWzFdOwoJCQkJCWNvdmVyLmRhdGFbbyArIDJdICs9IGNvbFsyXTsKCQkJCX0KCQkJfQoJCQlpZiAoY292ZXJlZCA+IDApIHsKCQkJCWNvdmVyLmRhdGFbbyArIDNdID0gMjU1OwoJCQkJYW55Kys7CgkJCQlpZiAoY292ZXJlZCA9PT0gYWN0aXZlLmxlbmd0aCkgYWxsKys7CgkJCX0KCQkJaWYgKGEgPj0gQUxQSEFfVEVTVCkgewoJCQkJY29sb3IuZGF0YVtvXSA9IChyIC8gYSkgKiAyNTU7CgkJCQljb2xvci5kYXRhW28gKyAxXSA9IChnIC8gYSkgKiAyNTU7CgkJCQljb2xvci5kYXRhW28gKyAyXSA9IChiIC8gYSkgKiAyNTU7CgkJCQljb2xvci5kYXRhW28gKyAzXSA9IDI1NTsKCQkJCXBhc3NlZCsrOwoJCQl9CgkJfQoJfQoJcmV0dXJuIHsgc2l6ZSwgY29sb3IsIGNvdmVyLCBmaWxsZWQ6IHBhc3NlZCAvIChzaXplICogc2l6ZSksIG92ZXJsYXA6IGFueSA+IDAgPyBhbGwgLyBhbnkgOiAwIH07Cn0KCmFzeW5jIGZ1bmN0aW9uIGxvYWRSR0JBKHBhdGg6IHN0cmluZyk6IFByb21pc2U8eyBpbWFnZTogSW1hZ2VCaXRtYXA7IHBpeGVsczogVWludDhDbGFtcGVkQXJyYXkgfT4gewoJY29uc3QgYmxvYiA9IGF3YWl0IChhd2FpdCBmZXRjaChnZXRVcmwocGF0aCkpKS5ibG9iKCk7Cgljb25zdCBpbWFnZSA9IGF3YWl0IGNyZWF0ZUltYWdlQml0bWFwKGJsb2IsIHsgcHJlbXVsdGlwbHlBbHBoYTogIm5vbmUiLCBjb2xvclNwYWNlQ29udmVyc2lvbjogIm5vbmUiIH0pOwoJY29uc3QgY2FudmFzID0gbmV3IE9mZnNjcmVlbkNhbnZhcyhpbWFnZS53aWR0aCwgaW1hZ2UuaGVpZ2h0KTsKCWNvbnN0IGcgPSBjYW52YXMuZ2V0Q29udGV4dCgiMmQiKSBhcyBPZmZzY3JlZW5DYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7CglnLmRyYXdJbWFnZShpbWFnZSwgMCwgMCk7CglyZXR1cm4geyBpbWFnZSwgcGl4ZWxzOiBnLmdldEltYWdlRGF0YSgwLCAwLCBpbWFnZS53aWR0aCwgaW1hZ2UuaGVpZ2h0KS5kYXRhIH07Cn0KCmFzeW5jIGZ1bmN0aW9uIGxvYWRBdGxhcygpOiBQcm9taXNlPEF0bGFzPiB7Cgljb25zdCBbYWxiZWRvLCBub3JtYWxEZXB0aF0gPSBhd2FpdCBQcm9taXNlLmFsbChbbG9hZFJHQkEoQUxCRURPX1BBVEgpLCBsb2FkUkdCQShOT1JNQUxfREVQVEhfUEFUSCldKTsKCXJldHVybiB7CgkJc2l6ZTogYWxiZWRvLmltYWdlLndpZHRoLAoJCWZyYW1lU2l6ZTogYWxiZWRvLmltYWdlLndpZHRoIC8gRywKCQlhbGJlZG86IGFsYmVkby5waXhlbHMsCgkJbm9ybWFsRGVwdGg6IG5vcm1hbERlcHRoLnBpeGVscywKCQlpbWFnZTogYWxiZWRvLmltYWdlLAoJfTsKfQoKb3V0cHV0ID0geyBHLCBHMSwgRlJBTUVfQ09MT1JTLCBBTFBIQV9URVNULCBmcmFtZURpciwgbWFrZVZpZXcsIHByb2plY3QsIHJlbmRlclF1YWQsIGxvYWRBdGxhcyB9Owo=