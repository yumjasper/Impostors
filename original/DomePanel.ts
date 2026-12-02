// Panel 0: the capture dome. The 64 directions the tree was baked from, as the grid mesh on the
// hemisphere, always seen from the same angle; the scene camera's ray into it, the point where the ray
// crosses the dome, and the 3 grid points around it with their weights.

                                     
                           
                                                                                         
             
                
                   
                 
           
         
                        
                 
  
                                                
                                                                   
             
             
                                               
                                               
                                                                              
                                                                                                                     
                                                                     
  

const mirror = require("/Internals/mirror.ts")          ;
const draw = require("/Internals/draw.ts")        ;

// fixed look at the dome: 29 deg above the horizon, from the front right
const LOOK_EL = 0.5;
const LOOK_AZ = 0.55;
const CAMERA_DISTANCE = 1.8; // in dome radii

const look       = [Math.cos(LOOK_EL) * Math.sin(LOOK_AZ), Math.sin(LOOK_EL), Math.cos(LOOK_EL) * Math.cos(LOOK_AZ)];
const lookRight       = (() => {
	const r       = [look[2], 0, -look[0]];
	const l = Math.hypot(r[0], r[2]);
	return [r[0] / l, 0, r[2] / l];
})();
const lookUp       = [
	look[1] * lookRight[2] - look[2] * lookRight[1],
	look[2] * lookRight[0] - look[0] * lookRight[2],
	look[0] * lookRight[1] - look[1] * lookRight[0],
];
const dot = (a      , b      )         => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];

// grid directions, computed once
const nodes           = [];
for (let j = 0; j <= mirror.G1; j++) {
	nodes.push([]);
	for (let i = 0; i <= mirror.G1; i++) nodes[j].push(mirror.frameDir(i, j));
}

const deg = (rad        )         => Math.round((rad * 180) / Math.PI);

output = {
	label: "Capture dome: the camera ray and the 3 nearest baked directions",
	draw(g                          , size        , s            )       {
		const k = size / 320;
		const scale = size * 0.34;
		const cx = size / 2;
		const cy = size * 0.66;
		// x, y on the canvas and depth toward the viewer
		const at = (p      )                           => [cx + dot(p, lookRight) * scale, cy - dot(p, lookUp) * scale, dot(p, look)];
		const node = (i        , j        )                           => at(nodes[j][i]);

		// horizon
		g.strokeStyle = "rgb(236 234 228 / 10%)";
		g.lineWidth = 1.2 * k;
		g.beginPath();
		for (let n = 0; n <= 64; n++) {
			const a = (n / 64) * Math.PI * 2;
			const p = at([Math.sin(a), 0, Math.cos(a)]);
			if (n === 0) g.moveTo(p[0], p[1]);
			else g.lineTo(p[0], p[1]);
		}
		g.stroke();

		// grid mesh: the far side fainter
		draw.gridEdges((a    , b    ) => {
			const p = node(a[0], a[1]);
			const q = node(b[0], b[1]);
			g.strokeStyle = p[2] + q[2] > -0.2 ? "rgb(236 234 228 / 20%)" : "rgb(236 234 228 / 7%)";
			g.beginPath();
			g.moveTo(p[0], p[1]);
			g.lineTo(q[0], q[1]);
			g.stroke();
		});
		for (let j = 0; j <= mirror.G1; j++) {
			for (let i = 0; i <= mirror.G1; i++) {
				const p = node(i, j);
				draw.disc(g, [p[0], p[1]], 2 * k, p[2] > -0.1 ? "rgb(236 234 228 / 35%)" : "rgb(236 234 228 / 12%)");
			}
		}

		const v = s.view;
		const hit = at(v.d);
		const camera = at([v.d[0] * CAMERA_DISTANCE, v.d[1] * CAMERA_DISTANCE, v.d[2] * CAMERA_DISTANCE]);
		const center = at([0, 0, 0]);

		// the ray continues to the center, behind the dome
		g.strokeStyle = "rgb(236 234 228 / 25%)";
		g.lineWidth = 1.2 * k;
		g.setLineDash([5 * k, 5 * k]);
		g.beginPath();
		g.moveTo(hit[0], hit[1]);
		g.lineTo(center[0], center[1]);
		g.stroke();
		g.setLineDash([]);

		const framePt = (fr       )     => {
			const p = node(fr.i, fr.j);
			return [p[0], p[1]];
		};
		if (v.blend) draw.weightTriangle(g, v.frames, framePt, [hit[0], hit[1]], 2 * k);
		v.frames.forEach((fr       , n        ) => draw.disc(g, framePt(fr), (3 + 7 * fr.w) * k, draw.frameColor(n)));

		g.strokeStyle = draw.INK;
		g.lineWidth = 2 * k;
		g.beginPath();
		g.moveTo(camera[0], camera[1]);
		g.lineTo(hit[0], hit[1]);
		g.stroke();
		draw.disc(g, [camera[0], camera[1]], 6.5 * k, draw.INK);
		draw.viewPoint(g, [hit[0], hit[1]], 5 * k);
		draw.disc(g, [center[0], center[1]], 3 * k, "rgb(236 234 228 / 50%)");
	},
	caption(s            )                   {
		const d = s.view.d;
		const el = deg(Math.asin(Math.max(-1, Math.min(1, d[1]))));
		const az = (deg(Math.atan2(d[0], d[2])) + 360) % 360;
		return [`el ${el}°  az ${az}°`, `grid ${s.view.grid[0].toFixed(2)}, ${s.view.grid[1].toFixed(2)}`];
	},
};

//# kvy-ts-source=Ly8gUGFuZWwgMDogdGhlIGNhcHR1cmUgZG9tZS4gVGhlIDY0IGRpcmVjdGlvbnMgdGhlIHRyZWUgd2FzIGJha2VkIGZyb20sIGFzIHRoZSBncmlkIG1lc2ggb24gdGhlCi8vIGhlbWlzcGhlcmUsIGFsd2F5cyBzZWVuIGZyb20gdGhlIHNhbWUgYW5nbGU7IHRoZSBzY2VuZSBjYW1lcmEncyByYXkgaW50byBpdCwgdGhlIHBvaW50IHdoZXJlIHRoZSByYXkKLy8gY3Jvc3NlcyB0aGUgZG9tZSwgYW5kIHRoZSAzIGdyaWQgcG9pbnRzIGFyb3VuZCBpdCB3aXRoIHRoZWlyIHdlaWdodHMuCgp0eXBlIFZlYzMgPSBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl07CnR5cGUgUHQgPSBbbnVtYmVyLCBudW1iZXJdOwp0eXBlIEZyYW1lID0geyBpOiBudW1iZXI7IGo6IG51bWJlcjsgdzogbnVtYmVyOyBmaWQ6IG51bWJlcjsgZjogVmVjMzsgcjogVmVjMzsgdTogVmVjMyB9Owp0eXBlIFZpZXcgPSB7CglibGVuZDogYm9vbGVhbjsKCXBhcmFsbGF4OiBib29sZWFuOwoJc3RyaXBzOiBib29sZWFuOwoJY2FtOiBWZWMzOwoJZDogVmVjMzsKCWdyaWQ6IFtudW1iZXIsIG51bWJlcl07CglmcmFtZXM6IEZyYW1lW107Cn07CnR5cGUgUGFuZWxTdGF0ZSA9IHsgdmlldzogVmlldzsgbWVzaDogYm9vbGVhbiB9Owp0eXBlIE1pcnJvciA9IHsgRzE6IG51bWJlcjsgZnJhbWVEaXIoaTogbnVtYmVyLCBqOiBudW1iZXIpOiBWZWMzIH07CnR5cGUgRHJhdyA9IHsKCUlOSzogc3RyaW5nOwoJZnJhbWVDb2xvcihrOiBudW1iZXIsIGFscGhhPzogbnVtYmVyKTogc3RyaW5nOwoJZ3JpZEVkZ2VzKGVkZ2U6IChhOiBQdCwgYjogUHQpID0+IHZvaWQpOiB2b2lkOwoJZGlzYyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHA6IFB0LCByYWRpdXM6IG51bWJlciwgZmlsbDogc3RyaW5nKTogdm9pZDsKCXdlaWdodFRyaWFuZ2xlKGc6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgZnJhbWVzOiBGcmFtZVtdLCBhdDogKGZyOiBGcmFtZSkgPT4gUHQsIHA6IFB0LCBsaW5lV2lkdGg6IG51bWJlcik6IHZvaWQ7Cgl2aWV3UG9pbnQoZzogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwOiBQdCwgcmFkaXVzOiBudW1iZXIpOiB2b2lkOwp9OwoKY29uc3QgbWlycm9yID0gcmVxdWlyZSgiL0ludGVybmFscy9taXJyb3IudHMiKSBhcyBNaXJyb3I7CmNvbnN0IGRyYXcgPSByZXF1aXJlKCIvSW50ZXJuYWxzL2RyYXcudHMiKSBhcyBEcmF3OwoKLy8gZml4ZWQgbG9vayBhdCB0aGUgZG9tZTogMjkgZGVnIGFib3ZlIHRoZSBob3Jpem9uLCBmcm9tIHRoZSBmcm9udCByaWdodApjb25zdCBMT09LX0VMID0gMC41Owpjb25zdCBMT09LX0FaID0gMC41NTsKY29uc3QgQ0FNRVJBX0RJU1RBTkNFID0gMS44OyAvLyBpbiBkb21lIHJhZGlpCgpjb25zdCBsb29rOiBWZWMzID0gW01hdGguY29zKExPT0tfRUwpICogTWF0aC5zaW4oTE9PS19BWiksIE1hdGguc2luKExPT0tfRUwpLCBNYXRoLmNvcyhMT09LX0VMKSAqIE1hdGguY29zKExPT0tfQVopXTsKY29uc3QgbG9va1JpZ2h0OiBWZWMzID0gKCgpID0+IHsKCWNvbnN0IHI6IFZlYzMgPSBbbG9va1syXSwgMCwgLWxvb2tbMF1dOwoJY29uc3QgbCA9IE1hdGguaHlwb3QoclswXSwgclsyXSk7CglyZXR1cm4gW3JbMF0gLyBsLCAwLCByWzJdIC8gbF07Cn0pKCk7CmNvbnN0IGxvb2tVcDogVmVjMyA9IFsKCWxvb2tbMV0gKiBsb29rUmlnaHRbMl0gLSBsb29rWzJdICogbG9va1JpZ2h0WzFdLAoJbG9va1syXSAqIGxvb2tSaWdodFswXSAtIGxvb2tbMF0gKiBsb29rUmlnaHRbMl0sCglsb29rWzBdICogbG9va1JpZ2h0WzFdIC0gbG9va1sxXSAqIGxvb2tSaWdodFswXSwKXTsKY29uc3QgZG90ID0gKGE6IFZlYzMsIGI6IFZlYzMpOiBudW1iZXIgPT4gYVswXSAqIGJbMF0gKyBhWzFdICogYlsxXSArIGFbMl0gKiBiWzJdOwoKLy8gZ3JpZCBkaXJlY3Rpb25zLCBjb21wdXRlZCBvbmNlCmNvbnN0IG5vZGVzOiBWZWMzW11bXSA9IFtdOwpmb3IgKGxldCBqID0gMDsgaiA8PSBtaXJyb3IuRzE7IGorKykgewoJbm9kZXMucHVzaChbXSk7Cglmb3IgKGxldCBpID0gMDsgaSA8PSBtaXJyb3IuRzE7IGkrKykgbm9kZXNbal0ucHVzaChtaXJyb3IuZnJhbWVEaXIoaSwgaikpOwp9Cgpjb25zdCBkZWcgPSAocmFkOiBudW1iZXIpOiBudW1iZXIgPT4gTWF0aC5yb3VuZCgocmFkICogMTgwKSAvIE1hdGguUEkpOwoKb3V0cHV0ID0gewoJbGFiZWw6ICJDYXB0dXJlIGRvbWU6IHRoZSBjYW1lcmEgcmF5IGFuZCB0aGUgMyBuZWFyZXN0IGJha2VkIGRpcmVjdGlvbnMiLAoJZHJhdyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpemU6IG51bWJlciwgczogUGFuZWxTdGF0ZSk6IHZvaWQgewoJCWNvbnN0IGsgPSBzaXplIC8gMzIwOwoJCWNvbnN0IHNjYWxlID0gc2l6ZSAqIDAuMzQ7CgkJY29uc3QgY3ggPSBzaXplIC8gMjsKCQljb25zdCBjeSA9IHNpemUgKiAwLjY2OwoJCS8vIHgsIHkgb24gdGhlIGNhbnZhcyBhbmQgZGVwdGggdG93YXJkIHRoZSB2aWV3ZXIKCQljb25zdCBhdCA9IChwOiBWZWMzKTogW251bWJlciwgbnVtYmVyLCBudW1iZXJdID0+IFtjeCArIGRvdChwLCBsb29rUmlnaHQpICogc2NhbGUsIGN5IC0gZG90KHAsIGxvb2tVcCkgKiBzY2FsZSwgZG90KHAsIGxvb2spXTsKCQljb25zdCBub2RlID0gKGk6IG51bWJlciwgajogbnVtYmVyKTogW251bWJlciwgbnVtYmVyLCBudW1iZXJdID0+IGF0KG5vZGVzW2pdW2ldKTsKCgkJLy8gaG9yaXpvbgoJCWcuc3Ryb2tlU3R5bGUgPSAicmdiKDIzNiAyMzQgMjI4IC8gMTAlKSI7CgkJZy5saW5lV2lkdGggPSAxLjIgKiBrOwoJCWcuYmVnaW5QYXRoKCk7CgkJZm9yIChsZXQgbiA9IDA7IG4gPD0gNjQ7IG4rKykgewoJCQljb25zdCBhID0gKG4gLyA2NCkgKiBNYXRoLlBJICogMjsKCQkJY29uc3QgcCA9IGF0KFtNYXRoLnNpbihhKSwgMCwgTWF0aC5jb3MoYSldKTsKCQkJaWYgKG4gPT09IDApIGcubW92ZVRvKHBbMF0sIHBbMV0pOwoJCQllbHNlIGcubGluZVRvKHBbMF0sIHBbMV0pOwoJCX0KCQlnLnN0cm9rZSgpOwoKCQkvLyBncmlkIG1lc2g6IHRoZSBmYXIgc2lkZSBmYWludGVyCgkJZHJhdy5ncmlkRWRnZXMoKGE6IFB0LCBiOiBQdCkgPT4gewoJCQljb25zdCBwID0gbm9kZShhWzBdLCBhWzFdKTsKCQkJY29uc3QgcSA9IG5vZGUoYlswXSwgYlsxXSk7CgkJCWcuc3Ryb2tlU3R5bGUgPSBwWzJdICsgcVsyXSA+IC0wLjIgPyAicmdiKDIzNiAyMzQgMjI4IC8gMjAlKSIgOiAicmdiKDIzNiAyMzQgMjI4IC8gNyUpIjsKCQkJZy5iZWdpblBhdGgoKTsKCQkJZy5tb3ZlVG8ocFswXSwgcFsxXSk7CgkJCWcubGluZVRvKHFbMF0sIHFbMV0pOwoJCQlnLnN0cm9rZSgpOwoJCX0pOwoJCWZvciAobGV0IGogPSAwOyBqIDw9IG1pcnJvci5HMTsgaisrKSB7CgkJCWZvciAobGV0IGkgPSAwOyBpIDw9IG1pcnJvci5HMTsgaSsrKSB7CgkJCQljb25zdCBwID0gbm9kZShpLCBqKTsKCQkJCWRyYXcuZGlzYyhnLCBbcFswXSwgcFsxXV0sIDIgKiBrLCBwWzJdID4gLTAuMSA/ICJyZ2IoMjM2IDIzNCAyMjggLyAzNSUpIiA6ICJyZ2IoMjM2IDIzNCAyMjggLyAxMiUpIik7CgkJCX0KCQl9CgoJCWNvbnN0IHYgPSBzLnZpZXc7CgkJY29uc3QgaGl0ID0gYXQodi5kKTsKCQljb25zdCBjYW1lcmEgPSBhdChbdi5kWzBdICogQ0FNRVJBX0RJU1RBTkNFLCB2LmRbMV0gKiBDQU1FUkFfRElTVEFOQ0UsIHYuZFsyXSAqIENBTUVSQV9ESVNUQU5DRV0pOwoJCWNvbnN0IGNlbnRlciA9IGF0KFswLCAwLCAwXSk7CgoJCS8vIHRoZSByYXkgY29udGludWVzIHRvIHRoZSBjZW50ZXIsIGJlaGluZCB0aGUgZG9tZQoJCWcuc3Ryb2tlU3R5bGUgPSAicmdiKDIzNiAyMzQgMjI4IC8gMjUlKSI7CgkJZy5saW5lV2lkdGggPSAxLjIgKiBrOwoJCWcuc2V0TGluZURhc2goWzUgKiBrLCA1ICoga10pOwoJCWcuYmVnaW5QYXRoKCk7CgkJZy5tb3ZlVG8oaGl0WzBdLCBoaXRbMV0pOwoJCWcubGluZVRvKGNlbnRlclswXSwgY2VudGVyWzFdKTsKCQlnLnN0cm9rZSgpOwoJCWcuc2V0TGluZURhc2goW10pOwoKCQljb25zdCBmcmFtZVB0ID0gKGZyOiBGcmFtZSk6IFB0ID0+IHsKCQkJY29uc3QgcCA9IG5vZGUoZnIuaSwgZnIuaik7CgkJCXJldHVybiBbcFswXSwgcFsxXV07CgkJfTsKCQlpZiAodi5ibGVuZCkgZHJhdy53ZWlnaHRUcmlhbmdsZShnLCB2LmZyYW1lcywgZnJhbWVQdCwgW2hpdFswXSwgaGl0WzFdXSwgMiAqIGspOwoJCXYuZnJhbWVzLmZvckVhY2goKGZyOiBGcmFtZSwgbjogbnVtYmVyKSA9PiBkcmF3LmRpc2MoZywgZnJhbWVQdChmciksICgzICsgNyAqIGZyLncpICogaywgZHJhdy5mcmFtZUNvbG9yKG4pKSk7CgoJCWcuc3Ryb2tlU3R5bGUgPSBkcmF3LklOSzsKCQlnLmxpbmVXaWR0aCA9IDIgKiBrOwoJCWcuYmVnaW5QYXRoKCk7CgkJZy5tb3ZlVG8oY2FtZXJhWzBdLCBjYW1lcmFbMV0pOwoJCWcubGluZVRvKGhpdFswXSwgaGl0WzFdKTsKCQlnLnN0cm9rZSgpOwoJCWRyYXcuZGlzYyhnLCBbY2FtZXJhWzBdLCBjYW1lcmFbMV1dLCA2LjUgKiBrLCBkcmF3LklOSyk7CgkJZHJhdy52aWV3UG9pbnQoZywgW2hpdFswXSwgaGl0WzFdXSwgNSAqIGspOwoJCWRyYXcuZGlzYyhnLCBbY2VudGVyWzBdLCBjZW50ZXJbMV1dLCAzICogaywgInJnYigyMzYgMjM0IDIyOCAvIDUwJSkiKTsKCX0sCgljYXB0aW9uKHM6IFBhbmVsU3RhdGUpOiBbc3RyaW5nLCBzdHJpbmddIHsKCQljb25zdCBkID0gcy52aWV3LmQ7CgkJY29uc3QgZWwgPSBkZWcoTWF0aC5hc2luKE1hdGgubWF4KC0xLCBNYXRoLm1pbigxLCBkWzFdKSkpKTsKCQljb25zdCBheiA9IChkZWcoTWF0aC5hdGFuMihkWzBdLCBkWzJdKSkgKyAzNjApICUgMzYwOwoJCXJldHVybiBbYGVsICR7ZWx9wrAgIGF6ICR7YXp9wrBgLCBgZ3JpZCAke3Mudmlldy5ncmlkWzBdLnRvRml4ZWQoMil9LCAke3Mudmlldy5ncmlkWzFdLnRvRml4ZWQoMil9YF07Cgl9LAp9Owo=