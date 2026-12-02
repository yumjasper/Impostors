// Panel 2: where the impostor quad reads frame A. Background: frame A's baked depth (brighter = nearer
// to the camera that baked it). The violet mesh: points of the quad you see, projected onto frame A's
// plane (uv0); they turn and squeeze because you look from a slightly different angle than the bake.
// Each dot: where depth parallax moves that point along your ray (uv), and its tail is the move.

                                     
                                                                                         
                                                                                                       
                                                                                                            
                                               
               
           
                                                                                               
  
                                                                                                                                                          

const mirror = require("/Internals/mirror.ts")          ;
const draw = require("/Internals/draw.ts")        ;

const STEPS = 12; // quad points per side

// depth of one frame as gray, near = bright, empty texels black (covered = albedo alpha >= 0.3)
const depthImages = new Map                         ();
function depthImage(atlas       , fr       )                  {
	const cached = depthImages.get(fr.fid);
	if (cached) return cached;
	const S = atlas.frameSize;
	const W = atlas.size;
	const img = new ImageData(S, S);
	for (let y = 0; y < S; y++) {
		const row = (mirror.G - 1 - fr.j) * S + y; // image rows are top-down
		for (let x = 0; x < S; x++) {
			const i = (row * W + fr.i * S + x) * 4;
			const covered = atlas.albedo[i + 3] >= 77;
			const depth = atlas.normalDepth[i + 3] / 255;
			const gray = covered ? 40 + 215 * Math.min(1, Math.max(0, (0.62 - depth) / 0.3)) : 0;
			const o = (y * S + x) * 4;
			img.data[o] = gray;
			img.data[o + 1] = gray;
			img.data[o + 2] = gray;
			img.data[o + 3] = 255;
		}
	}
	const canvas = new OffscreenCanvas(S, S);
	(canvas.getContext("2d")                                     ).putImageData(img, 0, 0);
	depthImages.set(fr.fid, canvas);
	return canvas;
}

;                                               

function quadPoints(s            )          {
	const fr = s.view.frames[0];
	const pts          = [];
	for (let j = 0; j <= STEPS; j++) {
		for (let i = 0; i <= STEPS; i++) {
			const qx = i / STEPS;
			const qy = j / STEPS;
			const b = s.view.rows[Math.min(7, Math.floor(qy * 8))];
			const inStrip = !!b && qx >= b[0] - 1e-6 && qx <= b[1] + 1e-6;
			pts.push({ uv: mirror.project(s.view, s.atlas, fr, qx, qy, [0, 0, 0, 0]), inStrip });
		}
	}
	return pts;
}

output = {
	label: "Frame A depth: where the quad samples it, and the parallax shift",
	draw(g                          , size        , s            )       {
		const k = size / 320;
		const fr = s.view.frames[0];
		g.fillStyle = "rgb(0 0 0)";
		g.fillRect(0, 0, size, size);
		g.imageSmoothingEnabled = true;
		g.drawImage(depthImage(s.atlas, fr), 0, 0, size, size);

		const pts = quadPoints(s);
		const X = (u        )         => u * size;
		const Yp = (v        )         => (1 - v) * size;
		const at = (i        , j        )        => pts[j * (STEPS + 1) + i];

		// the quad on frame A's plane
		g.strokeStyle = draw.frameColor(0, 0.4);
		g.lineWidth = 1 * k;
		g.beginPath();
		for (let j = 0; j <= STEPS; j++) {
			for (let i = 0; i <= STEPS; i++) {
				const a = at(i, j).uv;
				if (i < STEPS) {
					const b = at(i + 1, j).uv;
					g.moveTo(X(a[0]), Yp(a[1]));
					g.lineTo(X(b[0]), Yp(b[1]));
				}
				if (j < STEPS) {
					const b = at(i, j + 1).uv;
					g.moveTo(X(a[0]), Yp(a[1]));
					g.lineTo(X(b[0]), Yp(b[1]));
				}
			}
		}
		g.stroke();

		// parallax: uv0 -> uv, only for points the strips keep
		g.strokeStyle = draw.frameColor(0, 0.95);
		g.lineWidth = 1.6 * k;
		for (const p of pts) {
			if (!p.inStrip) continue;
			g.beginPath();
			g.moveTo(X(p.uv[0]), Yp(p.uv[1]));
			g.lineTo(X(p.uv[2]), Yp(p.uv[3]));
			g.stroke();
			draw.disc(g, [X(p.uv[2]), Yp(p.uv[3])], 2.8 * k, draw.frameColor(0));
		}
	},
	caption(s            )                   {
		const fr = s.view.frames[0];
		if (!s.view.parallax) return [`frame ${fr.i},${fr.j}`, "flat plane"];
		let shift = 0;
		for (const p of quadPoints(s)) {
			if (p.inStrip) shift = Math.max(shift, Math.hypot(p.uv[2] - p.uv[0], p.uv[3] - p.uv[1]));
		}
		return [`frame ${fr.i},${fr.j}`, `shift ≤ ${(shift * 100).toFixed(1)} %`];
	},
};

//# kvy-ts-source=Ly8gUGFuZWwgMjogd2hlcmUgdGhlIGltcG9zdG9yIHF1YWQgcmVhZHMgZnJhbWUgQS4gQmFja2dyb3VuZDogZnJhbWUgQSdzIGJha2VkIGRlcHRoIChicmlnaHRlciA9IG5lYXJlcgovLyB0byB0aGUgY2FtZXJhIHRoYXQgYmFrZWQgaXQpLiBUaGUgdmlvbGV0IG1lc2g6IHBvaW50cyBvZiB0aGUgcXVhZCB5b3Ugc2VlLCBwcm9qZWN0ZWQgb250byBmcmFtZSBBJ3MKLy8gcGxhbmUgKHV2MCk7IHRoZXkgdHVybiBhbmQgc3F1ZWV6ZSBiZWNhdXNlIHlvdSBsb29rIGZyb20gYSBzbGlnaHRseSBkaWZmZXJlbnQgYW5nbGUgdGhhbiB0aGUgYmFrZS4KLy8gRWFjaCBkb3Q6IHdoZXJlIGRlcHRoIHBhcmFsbGF4IG1vdmVzIHRoYXQgcG9pbnQgYWxvbmcgeW91ciByYXkgKHV2KSwgYW5kIGl0cyB0YWlsIGlzIHRoZSBtb3ZlLgoKdHlwZSBWZWMzID0gW251bWJlciwgbnVtYmVyLCBudW1iZXJdOwp0eXBlIEZyYW1lID0geyBpOiBudW1iZXI7IGo6IG51bWJlcjsgdzogbnVtYmVyOyBmaWQ6IG51bWJlcjsgZjogVmVjMzsgcjogVmVjMzsgdTogVmVjMyB9Owp0eXBlIFZpZXcgPSB7IHBhcmFsbGF4OiBib29sZWFuOyBzdHJpcHM6IGJvb2xlYW47IGZyYW1lczogRnJhbWVbXTsgcm93czogKFtudW1iZXIsIG51bWJlcl0gfCBudWxsKVtdIH07CnR5cGUgQXRsYXMgPSB7IHNpemU6IG51bWJlcjsgZnJhbWVTaXplOiBudW1iZXI7IGFsYmVkbzogVWludDhDbGFtcGVkQXJyYXk7IG5vcm1hbERlcHRoOiBVaW50OENsYW1wZWRBcnJheSB9Owp0eXBlIFBhbmVsU3RhdGUgPSB7IHZpZXc6IFZpZXc7IGF0bGFzOiBBdGxhcyB9Owp0eXBlIE1pcnJvciA9IHsKCUc6IG51bWJlcjsKCXByb2plY3QodmlldzogVmlldywgYXRsYXM6IEF0bGFzLCBmcjogRnJhbWUsIHF4OiBudW1iZXIsIHF5OiBudW1iZXIsIG91dDogbnVtYmVyW10pOiBudW1iZXJbXTsKfTsKdHlwZSBEcmF3ID0geyBmcmFtZUNvbG9yKGs6IG51bWJlciwgYWxwaGE/OiBudW1iZXIpOiBzdHJpbmc7IGRpc2MoZzogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwOiBbbnVtYmVyLCBudW1iZXJdLCByYWRpdXM6IG51bWJlciwgZmlsbDogc3RyaW5nKTogdm9pZCB9OwoKY29uc3QgbWlycm9yID0gcmVxdWlyZSgiL0ludGVybmFscy9taXJyb3IudHMiKSBhcyBNaXJyb3I7CmNvbnN0IGRyYXcgPSByZXF1aXJlKCIvSW50ZXJuYWxzL2RyYXcudHMiKSBhcyBEcmF3OwoKY29uc3QgU1RFUFMgPSAxMjsgLy8gcXVhZCBwb2ludHMgcGVyIHNpZGUKCi8vIGRlcHRoIG9mIG9uZSBmcmFtZSBhcyBncmF5LCBuZWFyID0gYnJpZ2h0LCBlbXB0eSB0ZXhlbHMgYmxhY2sgKGNvdmVyZWQgPSBhbGJlZG8gYWxwaGEgPj0gMC4zKQpjb25zdCBkZXB0aEltYWdlcyA9IG5ldyBNYXA8bnVtYmVyLCBPZmZzY3JlZW5DYW52YXM+KCk7CmZ1bmN0aW9uIGRlcHRoSW1hZ2UoYXRsYXM6IEF0bGFzLCBmcjogRnJhbWUpOiBPZmZzY3JlZW5DYW52YXMgewoJY29uc3QgY2FjaGVkID0gZGVwdGhJbWFnZXMuZ2V0KGZyLmZpZCk7CglpZiAoY2FjaGVkKSByZXR1cm4gY2FjaGVkOwoJY29uc3QgUyA9IGF0bGFzLmZyYW1lU2l6ZTsKCWNvbnN0IFcgPSBhdGxhcy5zaXplOwoJY29uc3QgaW1nID0gbmV3IEltYWdlRGF0YShTLCBTKTsKCWZvciAobGV0IHkgPSAwOyB5IDwgUzsgeSsrKSB7CgkJY29uc3Qgcm93ID0gKG1pcnJvci5HIC0gMSAtIGZyLmopICogUyArIHk7IC8vIGltYWdlIHJvd3MgYXJlIHRvcC1kb3duCgkJZm9yIChsZXQgeCA9IDA7IHggPCBTOyB4KyspIHsKCQkJY29uc3QgaSA9IChyb3cgKiBXICsgZnIuaSAqIFMgKyB4KSAqIDQ7CgkJCWNvbnN0IGNvdmVyZWQgPSBhdGxhcy5hbGJlZG9baSArIDNdID49IDc3OwoJCQljb25zdCBkZXB0aCA9IGF0bGFzLm5vcm1hbERlcHRoW2kgKyAzXSAvIDI1NTsKCQkJY29uc3QgZ3JheSA9IGNvdmVyZWQgPyA0MCArIDIxNSAqIE1hdGgubWluKDEsIE1hdGgubWF4KDAsICgwLjYyIC0gZGVwdGgpIC8gMC4zKSkgOiAwOwoJCQljb25zdCBvID0gKHkgKiBTICsgeCkgKiA0OwoJCQlpbWcuZGF0YVtvXSA9IGdyYXk7CgkJCWltZy5kYXRhW28gKyAxXSA9IGdyYXk7CgkJCWltZy5kYXRhW28gKyAyXSA9IGdyYXk7CgkJCWltZy5kYXRhW28gKyAzXSA9IDI1NTsKCQl9Cgl9Cgljb25zdCBjYW52YXMgPSBuZXcgT2Zmc2NyZWVuQ2FudmFzKFMsIFMpOwoJKGNhbnZhcy5nZXRDb250ZXh0KCIyZCIpIGFzIE9mZnNjcmVlbkNhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCkucHV0SW1hZ2VEYXRhKGltZywgMCwgMCk7CglkZXB0aEltYWdlcy5zZXQoZnIuZmlkLCBjYW52YXMpOwoJcmV0dXJuIGNhbnZhczsKfQoKdHlwZSBQb2ludCA9IHsgdXY6IG51bWJlcltdOyBpblN0cmlwOiBib29sZWFuIH07CgpmdW5jdGlvbiBxdWFkUG9pbnRzKHM6IFBhbmVsU3RhdGUpOiBQb2ludFtdIHsKCWNvbnN0IGZyID0gcy52aWV3LmZyYW1lc1swXTsKCWNvbnN0IHB0czogUG9pbnRbXSA9IFtdOwoJZm9yIChsZXQgaiA9IDA7IGogPD0gU1RFUFM7IGorKykgewoJCWZvciAobGV0IGkgPSAwOyBpIDw9IFNURVBTOyBpKyspIHsKCQkJY29uc3QgcXggPSBpIC8gU1RFUFM7CgkJCWNvbnN0IHF5ID0gaiAvIFNURVBTOwoJCQljb25zdCBiID0gcy52aWV3LnJvd3NbTWF0aC5taW4oNywgTWF0aC5mbG9vcihxeSAqIDgpKV07CgkJCWNvbnN0IGluU3RyaXAgPSAhIWIgJiYgcXggPj0gYlswXSAtIDFlLTYgJiYgcXggPD0gYlsxXSArIDFlLTY7CgkJCXB0cy5wdXNoKHsgdXY6IG1pcnJvci5wcm9qZWN0KHMudmlldywgcy5hdGxhcywgZnIsIHF4LCBxeSwgWzAsIDAsIDAsIDBdKSwgaW5TdHJpcCB9KTsKCQl9Cgl9CglyZXR1cm4gcHRzOwp9CgpvdXRwdXQgPSB7CglsYWJlbDogIkZyYW1lIEEgZGVwdGg6IHdoZXJlIHRoZSBxdWFkIHNhbXBsZXMgaXQsIGFuZCB0aGUgcGFyYWxsYXggc2hpZnQiLAoJZHJhdyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpemU6IG51bWJlciwgczogUGFuZWxTdGF0ZSk6IHZvaWQgewoJCWNvbnN0IGsgPSBzaXplIC8gMzIwOwoJCWNvbnN0IGZyID0gcy52aWV3LmZyYW1lc1swXTsKCQlnLmZpbGxTdHlsZSA9ICJyZ2IoMCAwIDApIjsKCQlnLmZpbGxSZWN0KDAsIDAsIHNpemUsIHNpemUpOwoJCWcuaW1hZ2VTbW9vdGhpbmdFbmFibGVkID0gdHJ1ZTsKCQlnLmRyYXdJbWFnZShkZXB0aEltYWdlKHMuYXRsYXMsIGZyKSwgMCwgMCwgc2l6ZSwgc2l6ZSk7CgoJCWNvbnN0IHB0cyA9IHF1YWRQb2ludHMocyk7CgkJY29uc3QgWCA9ICh1OiBudW1iZXIpOiBudW1iZXIgPT4gdSAqIHNpemU7CgkJY29uc3QgWXAgPSAodjogbnVtYmVyKTogbnVtYmVyID0+ICgxIC0gdikgKiBzaXplOwoJCWNvbnN0IGF0ID0gKGk6IG51bWJlciwgajogbnVtYmVyKTogUG9pbnQgPT4gcHRzW2ogKiAoU1RFUFMgKyAxKSArIGldOwoKCQkvLyB0aGUgcXVhZCBvbiBmcmFtZSBBJ3MgcGxhbmUKCQlnLnN0cm9rZVN0eWxlID0gZHJhdy5mcmFtZUNvbG9yKDAsIDAuNCk7CgkJZy5saW5lV2lkdGggPSAxICogazsKCQlnLmJlZ2luUGF0aCgpOwoJCWZvciAobGV0IGogPSAwOyBqIDw9IFNURVBTOyBqKyspIHsKCQkJZm9yIChsZXQgaSA9IDA7IGkgPD0gU1RFUFM7IGkrKykgewoJCQkJY29uc3QgYSA9IGF0KGksIGopLnV2OwoJCQkJaWYgKGkgPCBTVEVQUykgewoJCQkJCWNvbnN0IGIgPSBhdChpICsgMSwgaikudXY7CgkJCQkJZy5tb3ZlVG8oWChhWzBdKSwgWXAoYVsxXSkpOwoJCQkJCWcubGluZVRvKFgoYlswXSksIFlwKGJbMV0pKTsKCQkJCX0KCQkJCWlmIChqIDwgU1RFUFMpIHsKCQkJCQljb25zdCBiID0gYXQoaSwgaiArIDEpLnV2OwoJCQkJCWcubW92ZVRvKFgoYVswXSksIFlwKGFbMV0pKTsKCQkJCQlnLmxpbmVUbyhYKGJbMF0pLCBZcChiWzFdKSk7CgkJCQl9CgkJCX0KCQl9CgkJZy5zdHJva2UoKTsKCgkJLy8gcGFyYWxsYXg6IHV2MCAtPiB1diwgb25seSBmb3IgcG9pbnRzIHRoZSBzdHJpcHMga2VlcAoJCWcuc3Ryb2tlU3R5bGUgPSBkcmF3LmZyYW1lQ29sb3IoMCwgMC45NSk7CgkJZy5saW5lV2lkdGggPSAxLjYgKiBrOwoJCWZvciAoY29uc3QgcCBvZiBwdHMpIHsKCQkJaWYgKCFwLmluU3RyaXApIGNvbnRpbnVlOwoJCQlnLmJlZ2luUGF0aCgpOwoJCQlnLm1vdmVUbyhYKHAudXZbMF0pLCBZcChwLnV2WzFdKSk7CgkJCWcubGluZVRvKFgocC51dlsyXSksIFlwKHAudXZbM10pKTsKCQkJZy5zdHJva2UoKTsKCQkJZHJhdy5kaXNjKGcsIFtYKHAudXZbMl0pLCBZcChwLnV2WzNdKV0sIDIuOCAqIGssIGRyYXcuZnJhbWVDb2xvcigwKSk7CgkJfQoJfSwKCWNhcHRpb24oczogUGFuZWxTdGF0ZSk6IFtzdHJpbmcsIHN0cmluZ10gewoJCWNvbnN0IGZyID0gcy52aWV3LmZyYW1lc1swXTsKCQlpZiAoIXMudmlldy5wYXJhbGxheCkgcmV0dXJuIFtgZnJhbWUgJHtmci5pfSwke2ZyLmp9YCwgImZsYXQgcGxhbmUiXTsKCQlsZXQgc2hpZnQgPSAwOwoJCWZvciAoY29uc3QgcCBvZiBxdWFkUG9pbnRzKHMpKSB7CgkJCWlmIChwLmluU3RyaXApIHNoaWZ0ID0gTWF0aC5tYXgoc2hpZnQsIE1hdGguaHlwb3QocC51dlsyXSAtIHAudXZbMF0sIHAudXZbM10gLSBwLnV2WzFdKSk7CgkJfQoJCXJldHVybiBbYGZyYW1lICR7ZnIuaX0sJHtmci5qfWAsIGBzaGlmdCDiiaQgJHsoc2hpZnQgKiAxMDApLnRvRml4ZWQoMSl9ICVgXTsKCX0sCn07Cg==