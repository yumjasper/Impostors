// Panel 1: the atlas is the same grid. Every frame of the baked atlas sits on one grid point of the dome,
// so the view lands at a point of the atlas, the triangle around it picks 3 frames, and the area of each
// part of the triangle is that frame's weight. The 3 frames are shown as bright as they weigh.

                                     
                           
                                                                                         
                                                                        
                                                                     
                                               
                                        
             
             
                                               
                                               
                                                                              
                                                                                                                     
                                                                     
  

const mirror = require("/Internals/mirror.ts")          ;
const draw = require("/Internals/draw.ts")        ;

// the atlas scaled to the panel once (drawing the 2048 px image every frame is wasted work)
let scaled                         = null;
function atlasAt(atlas       , size        )                  {
	if (scaled && scaled.width === size) return scaled;
	scaled = new OffscreenCanvas(size, size);
	const g = scaled.getContext("2d")                                     ;
	g.imageSmoothingQuality = "high";
	g.drawImage(atlas.image, 0, 0, size, size);
	return scaled;
}

const pct = (w        )         => String(Math.round(w * 100));

output = {
	label: "Atlas: the view point on the frame grid and the blend weights",
	draw(g                          , size        , s            )       {
		const k = size / 320;
		const G = mirror.G;
		const cell = size / G;
		const v = s.view;
		const small = atlasAt(s.atlas, size);
		// frame (i, j) is the grid point (i, j); rows go up in the atlas
		const pt = (i        , j        )     => [(i + 0.5) * cell, (G - 0.5 - j) * cell];

		g.globalAlpha = 0.2;
		g.drawImage(small, 0, 0);
		g.globalAlpha = 1;
		v.frames.forEach((fr       ) => {
			const x = fr.i * cell;
			const y = (G - 1 - fr.j) * cell;
			g.globalAlpha = 0.25 + 0.75 * fr.w;
			g.drawImage(small, x, y, cell, cell, x, y, cell, cell);
		});
		g.globalAlpha = 1;

		g.strokeStyle = "rgb(236 234 228 / 16%)";
		g.lineWidth = 1.2 * k;
		g.beginPath();
		draw.gridEdges((a    , b    ) => {
			const p = pt(a[0], a[1]);
			const q = pt(b[0], b[1]);
			g.moveTo(p[0], p[1]);
			g.lineTo(q[0], q[1]);
		});
		g.stroke();
		for (let j = 0; j < G; j++) for (let i = 0; i < G; i++) draw.disc(g, pt(i, j), 2.2 * k, "rgb(236 234 228 / 30%)");

		const view = pt(v.grid[0], v.grid[1]);
		const framePt = (fr       )     => pt(fr.i, fr.j);
		if (v.blend) draw.weightTriangle(g, v.frames, framePt, view, 2.2 * k);
		v.frames.forEach((fr       , n        ) => {
			g.strokeStyle = draw.frameColor(n);
			g.lineWidth = (1 + 4 * fr.w) * k;
			g.strokeRect(fr.i * cell + 1.5 * k, (G - 1 - fr.j) * cell + 1.5 * k, cell - 3 * k, cell - 3 * k);
			draw.disc(g, framePt(fr), (3 + 7 * fr.w) * k, draw.frameColor(n));
		});
		draw.viewPoint(g, view, 4.5 * k);
	},
	caption(s            )                   {
		const frames = s.view.frames;
		if (!s.view.blend) return [`${frames[0].i},${frames[0].j}`, "nearest frame"];
		return [frames.map((fr       ) => `${fr.i},${fr.j}`).join(" · "), frames.map((fr       ) => pct(fr.w)).join(" · ") + " %"];
	},
};

//# kvy-ts-source=Ly8gUGFuZWwgMTogdGhlIGF0bGFzIGlzIHRoZSBzYW1lIGdyaWQuIEV2ZXJ5IGZyYW1lIG9mIHRoZSBiYWtlZCBhdGxhcyBzaXRzIG9uIG9uZSBncmlkIHBvaW50IG9mIHRoZSBkb21lLAovLyBzbyB0aGUgdmlldyBsYW5kcyBhdCBhIHBvaW50IG9mIHRoZSBhdGxhcywgdGhlIHRyaWFuZ2xlIGFyb3VuZCBpdCBwaWNrcyAzIGZyYW1lcywgYW5kIHRoZSBhcmVhIG9mIGVhY2gKLy8gcGFydCBvZiB0aGUgdHJpYW5nbGUgaXMgdGhhdCBmcmFtZSdzIHdlaWdodC4gVGhlIDMgZnJhbWVzIGFyZSBzaG93biBhcyBicmlnaHQgYXMgdGhleSB3ZWlnaC4KCnR5cGUgVmVjMyA9IFtudW1iZXIsIG51bWJlciwgbnVtYmVyXTsKdHlwZSBQdCA9IFtudW1iZXIsIG51bWJlcl07CnR5cGUgRnJhbWUgPSB7IGk6IG51bWJlcjsgajogbnVtYmVyOyB3OiBudW1iZXI7IGZpZDogbnVtYmVyOyBmOiBWZWMzOyByOiBWZWMzOyB1OiBWZWMzIH07CnR5cGUgVmlldyA9IHsgYmxlbmQ6IGJvb2xlYW47IGdyaWQ6IFtudW1iZXIsIG51bWJlcl07IGZyYW1lczogRnJhbWVbXSB9Owp0eXBlIEF0bGFzID0geyBzaXplOiBudW1iZXI7IGZyYW1lU2l6ZTogbnVtYmVyOyBpbWFnZTogSW1hZ2VCaXRtYXAgfTsKdHlwZSBQYW5lbFN0YXRlID0geyB2aWV3OiBWaWV3OyBhdGxhczogQXRsYXMgfTsKdHlwZSBNaXJyb3IgPSB7IEc6IG51bWJlcjsgRzE6IG51bWJlciB9Owp0eXBlIERyYXcgPSB7CglJTks6IHN0cmluZzsKCWZyYW1lQ29sb3IoazogbnVtYmVyLCBhbHBoYT86IG51bWJlcik6IHN0cmluZzsKCWdyaWRFZGdlcyhlZGdlOiAoYTogUHQsIGI6IFB0KSA9PiB2b2lkKTogdm9pZDsKCWRpc2MoZzogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBwOiBQdCwgcmFkaXVzOiBudW1iZXIsIGZpbGw6IHN0cmluZyk6IHZvaWQ7Cgl3ZWlnaHRUcmlhbmdsZShnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGZyYW1lczogRnJhbWVbXSwgYXQ6IChmcjogRnJhbWUpID0+IFB0LCBwOiBQdCwgbGluZVdpZHRoOiBudW1iZXIpOiB2b2lkOwoJdmlld1BvaW50KGc6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcDogUHQsIHJhZGl1czogbnVtYmVyKTogdm9pZDsKfTsKCmNvbnN0IG1pcnJvciA9IHJlcXVpcmUoIi9JbnRlcm5hbHMvbWlycm9yLnRzIikgYXMgTWlycm9yOwpjb25zdCBkcmF3ID0gcmVxdWlyZSgiL0ludGVybmFscy9kcmF3LnRzIikgYXMgRHJhdzsKCi8vIHRoZSBhdGxhcyBzY2FsZWQgdG8gdGhlIHBhbmVsIG9uY2UgKGRyYXdpbmcgdGhlIDIwNDggcHggaW1hZ2UgZXZlcnkgZnJhbWUgaXMgd2FzdGVkIHdvcmspCmxldCBzY2FsZWQ6IE9mZnNjcmVlbkNhbnZhcyB8IG51bGwgPSBudWxsOwpmdW5jdGlvbiBhdGxhc0F0KGF0bGFzOiBBdGxhcywgc2l6ZTogbnVtYmVyKTogT2Zmc2NyZWVuQ2FudmFzIHsKCWlmIChzY2FsZWQgJiYgc2NhbGVkLndpZHRoID09PSBzaXplKSByZXR1cm4gc2NhbGVkOwoJc2NhbGVkID0gbmV3IE9mZnNjcmVlbkNhbnZhcyhzaXplLCBzaXplKTsKCWNvbnN0IGcgPSBzY2FsZWQuZ2V0Q29udGV4dCgiMmQiKSBhcyBPZmZzY3JlZW5DYW52YXNSZW5kZXJpbmdDb250ZXh0MkQ7CglnLmltYWdlU21vb3RoaW5nUXVhbGl0eSA9ICJoaWdoIjsKCWcuZHJhd0ltYWdlKGF0bGFzLmltYWdlLCAwLCAwLCBzaXplLCBzaXplKTsKCXJldHVybiBzY2FsZWQ7Cn0KCmNvbnN0IHBjdCA9ICh3OiBudW1iZXIpOiBzdHJpbmcgPT4gU3RyaW5nKE1hdGgucm91bmQodyAqIDEwMCkpOwoKb3V0cHV0ID0gewoJbGFiZWw6ICJBdGxhczogdGhlIHZpZXcgcG9pbnQgb24gdGhlIGZyYW1lIGdyaWQgYW5kIHRoZSBibGVuZCB3ZWlnaHRzIiwKCWRyYXcoZzogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaXplOiBudW1iZXIsIHM6IFBhbmVsU3RhdGUpOiB2b2lkIHsKCQljb25zdCBrID0gc2l6ZSAvIDMyMDsKCQljb25zdCBHID0gbWlycm9yLkc7CgkJY29uc3QgY2VsbCA9IHNpemUgLyBHOwoJCWNvbnN0IHYgPSBzLnZpZXc7CgkJY29uc3Qgc21hbGwgPSBhdGxhc0F0KHMuYXRsYXMsIHNpemUpOwoJCS8vIGZyYW1lIChpLCBqKSBpcyB0aGUgZ3JpZCBwb2ludCAoaSwgaik7IHJvd3MgZ28gdXAgaW4gdGhlIGF0bGFzCgkJY29uc3QgcHQgPSAoaTogbnVtYmVyLCBqOiBudW1iZXIpOiBQdCA9PiBbKGkgKyAwLjUpICogY2VsbCwgKEcgLSAwLjUgLSBqKSAqIGNlbGxdOwoKCQlnLmdsb2JhbEFscGhhID0gMC4yOwoJCWcuZHJhd0ltYWdlKHNtYWxsLCAwLCAwKTsKCQlnLmdsb2JhbEFscGhhID0gMTsKCQl2LmZyYW1lcy5mb3JFYWNoKChmcjogRnJhbWUpID0+IHsKCQkJY29uc3QgeCA9IGZyLmkgKiBjZWxsOwoJCQljb25zdCB5ID0gKEcgLSAxIC0gZnIuaikgKiBjZWxsOwoJCQlnLmdsb2JhbEFscGhhID0gMC4yNSArIDAuNzUgKiBmci53OwoJCQlnLmRyYXdJbWFnZShzbWFsbCwgeCwgeSwgY2VsbCwgY2VsbCwgeCwgeSwgY2VsbCwgY2VsbCk7CgkJfSk7CgkJZy5nbG9iYWxBbHBoYSA9IDE7CgoJCWcuc3Ryb2tlU3R5bGUgPSAicmdiKDIzNiAyMzQgMjI4IC8gMTYlKSI7CgkJZy5saW5lV2lkdGggPSAxLjIgKiBrOwoJCWcuYmVnaW5QYXRoKCk7CgkJZHJhdy5ncmlkRWRnZXMoKGE6IFB0LCBiOiBQdCkgPT4gewoJCQljb25zdCBwID0gcHQoYVswXSwgYVsxXSk7CgkJCWNvbnN0IHEgPSBwdChiWzBdLCBiWzFdKTsKCQkJZy5tb3ZlVG8ocFswXSwgcFsxXSk7CgkJCWcubGluZVRvKHFbMF0sIHFbMV0pOwoJCX0pOwoJCWcuc3Ryb2tlKCk7CgkJZm9yIChsZXQgaiA9IDA7IGogPCBHOyBqKyspIGZvciAobGV0IGkgPSAwOyBpIDwgRzsgaSsrKSBkcmF3LmRpc2MoZywgcHQoaSwgaiksIDIuMiAqIGssICJyZ2IoMjM2IDIzNCAyMjggLyAzMCUpIik7CgoJCWNvbnN0IHZpZXcgPSBwdCh2LmdyaWRbMF0sIHYuZ3JpZFsxXSk7CgkJY29uc3QgZnJhbWVQdCA9IChmcjogRnJhbWUpOiBQdCA9PiBwdChmci5pLCBmci5qKTsKCQlpZiAodi5ibGVuZCkgZHJhdy53ZWlnaHRUcmlhbmdsZShnLCB2LmZyYW1lcywgZnJhbWVQdCwgdmlldywgMi4yICogayk7CgkJdi5mcmFtZXMuZm9yRWFjaCgoZnI6IEZyYW1lLCBuOiBudW1iZXIpID0+IHsKCQkJZy5zdHJva2VTdHlsZSA9IGRyYXcuZnJhbWVDb2xvcihuKTsKCQkJZy5saW5lV2lkdGggPSAoMSArIDQgKiBmci53KSAqIGs7CgkJCWcuc3Ryb2tlUmVjdChmci5pICogY2VsbCArIDEuNSAqIGssIChHIC0gMSAtIGZyLmopICogY2VsbCArIDEuNSAqIGssIGNlbGwgLSAzICogaywgY2VsbCAtIDMgKiBrKTsKCQkJZHJhdy5kaXNjKGcsIGZyYW1lUHQoZnIpLCAoMyArIDcgKiBmci53KSAqIGssIGRyYXcuZnJhbWVDb2xvcihuKSk7CgkJfSk7CgkJZHJhdy52aWV3UG9pbnQoZywgdmlldywgNC41ICogayk7Cgl9LAoJY2FwdGlvbihzOiBQYW5lbFN0YXRlKTogW3N0cmluZywgc3RyaW5nXSB7CgkJY29uc3QgZnJhbWVzID0gcy52aWV3LmZyYW1lczsKCQlpZiAoIXMudmlldy5ibGVuZCkgcmV0dXJuIFtgJHtmcmFtZXNbMF0uaX0sJHtmcmFtZXNbMF0uan1gLCAibmVhcmVzdCBmcmFtZSJdOwoJCXJldHVybiBbZnJhbWVzLm1hcCgoZnI6IEZyYW1lKSA9PiBgJHtmci5pfSwke2ZyLmp9YCkuam9pbigiIMK3ICIpLCBmcmFtZXMubWFwKChmcjogRnJhbWUpID0+IHBjdChmci53KSkuam9pbigiIMK3ICIpICsgIiAlIl07Cgl9LAp9Owo=