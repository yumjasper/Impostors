// Drawing helpers shared by the Internals panels: frame colors, the edges of the 8x8 frame grid,
// and the blend triangle with its barycentric weights.

                                     
                           
                                                                                         
                                                                    

const mirror = require("/Internals/mirror.ts")                ;

const INK = "rgb(236 234 228)";
const INK_FAINT = "rgb(236 234 228 / 16%)";
const BACKDROP = "rgb(12 14 17)";

// frame k (0 = A, the heaviest) as a CSS color
function frameColor(k        , alpha = 1)         {
	const c = mirror.FRAME_COLORS[k];
	return `rgb(${c[0]} ${c[1]} ${c[2]} / ${alpha * 100}%)`;
}

// every edge of the grid mesh: right, up, and the (1, 1) diagonal that splits each cell into the
// two triangles the blend picks from
function gridEdges(edge                        )       {
	const n = mirror.G1;
	for (let j = 0; j <= n; j++) {
		for (let i = 0; i <= n; i++) {
			if (i < n) edge([i, j], [i + 1, j]);
			if (j < n) edge([i, j], [i, j + 1]);
			if (i < n && j < n) edge([i, j], [i + 1, j + 1]);
		}
	}
}

function disc(g                          , p    , radius        , fill        )       {
	g.fillStyle = fill;
	g.beginPath();
	g.arc(p[0], p[1], radius, 0, Math.PI * 2);
	g.fill();
}

// The blend triangle: p (the view) splits it into three parts. The part opposite a frame has the area
// of that frame's weight (barycentric coordinates), so it is filled with that frame's color.
function weightTriangle(g                          , frames         , at                   , p    , lineWidth        )       {
	if (frames.length < 3) return;
	const pts = frames.map(at);
	for (let k = 0; k < 3; k++) {
		const a = pts[(k + 1) % 3];
		const b = pts[(k + 2) % 3];
		g.fillStyle = frameColor(k, 0.55);
		g.beginPath();
		g.moveTo(p[0], p[1]);
		g.lineTo(a[0], a[1]);
		g.lineTo(b[0], b[1]);
		g.closePath();
		g.fill();
	}
	g.strokeStyle = INK;
	g.lineWidth = lineWidth;
	g.beginPath();
	g.moveTo(pts[0][0], pts[0][1]);
	g.lineTo(pts[1][0], pts[1][1]);
	g.lineTo(pts[2][0], pts[2][1]);
	g.closePath();
	g.stroke();
	g.strokeStyle = "rgb(236 234 228 / 70%)";
	g.lineWidth = lineWidth * 0.6;
	for (const q of pts) {
		g.beginPath();
		g.moveTo(p[0], p[1]);
		g.lineTo(q[0], q[1]);
		g.stroke();
	}
}

// the view point: a white disc with a dark ring
function viewPoint(g                          , p    , radius        )       {
	disc(g, p, radius, INK);
	g.strokeStyle = BACKDROP;
	g.lineWidth = radius * 0.35;
	g.stroke();
}

output = { INK, INK_FAINT, BACKDROP, frameColor, gridEdges, disc, weightTriangle, viewPoint };

//# kvy-ts-source=Ly8gRHJhd2luZyBoZWxwZXJzIHNoYXJlZCBieSB0aGUgSW50ZXJuYWxzIHBhbmVsczogZnJhbWUgY29sb3JzLCB0aGUgZWRnZXMgb2YgdGhlIDh4OCBmcmFtZSBncmlkLAovLyBhbmQgdGhlIGJsZW5kIHRyaWFuZ2xlIHdpdGggaXRzIGJhcnljZW50cmljIHdlaWdodHMuCgp0eXBlIFZlYzMgPSBbbnVtYmVyLCBudW1iZXIsIG51bWJlcl07CnR5cGUgUHQgPSBbbnVtYmVyLCBudW1iZXJdOwp0eXBlIEZyYW1lID0geyBpOiBudW1iZXI7IGo6IG51bWJlcjsgdzogbnVtYmVyOyBmaWQ6IG51bWJlcjsgZjogVmVjMzsgcjogVmVjMzsgdTogVmVjMyB9Owp0eXBlIE1pcnJvckNvbnN0cyA9IHsgRzogbnVtYmVyOyBHMTogbnVtYmVyOyBGUkFNRV9DT0xPUlM6IFZlYzNbXSB9OwoKY29uc3QgbWlycm9yID0gcmVxdWlyZSgiL0ludGVybmFscy9taXJyb3IudHMiKSBhcyBNaXJyb3JDb25zdHM7Cgpjb25zdCBJTksgPSAicmdiKDIzNiAyMzQgMjI4KSI7CmNvbnN0IElOS19GQUlOVCA9ICJyZ2IoMjM2IDIzNCAyMjggLyAxNiUpIjsKY29uc3QgQkFDS0RST1AgPSAicmdiKDEyIDE0IDE3KSI7CgovLyBmcmFtZSBrICgwID0gQSwgdGhlIGhlYXZpZXN0KSBhcyBhIENTUyBjb2xvcgpmdW5jdGlvbiBmcmFtZUNvbG9yKGs6IG51bWJlciwgYWxwaGEgPSAxKTogc3RyaW5nIHsKCWNvbnN0IGMgPSBtaXJyb3IuRlJBTUVfQ09MT1JTW2tdOwoJcmV0dXJuIGByZ2IoJHtjWzBdfSAke2NbMV19ICR7Y1syXX0gLyAke2FscGhhICogMTAwfSUpYDsKfQoKLy8gZXZlcnkgZWRnZSBvZiB0aGUgZ3JpZCBtZXNoOiByaWdodCwgdXAsIGFuZCB0aGUgKDEsIDEpIGRpYWdvbmFsIHRoYXQgc3BsaXRzIGVhY2ggY2VsbCBpbnRvIHRoZQovLyB0d28gdHJpYW5nbGVzIHRoZSBibGVuZCBwaWNrcyBmcm9tCmZ1bmN0aW9uIGdyaWRFZGdlcyhlZGdlOiAoYTogUHQsIGI6IFB0KSA9PiB2b2lkKTogdm9pZCB7Cgljb25zdCBuID0gbWlycm9yLkcxOwoJZm9yIChsZXQgaiA9IDA7IGogPD0gbjsgaisrKSB7CgkJZm9yIChsZXQgaSA9IDA7IGkgPD0gbjsgaSsrKSB7CgkJCWlmIChpIDwgbikgZWRnZShbaSwgal0sIFtpICsgMSwgal0pOwoJCQlpZiAoaiA8IG4pIGVkZ2UoW2ksIGpdLCBbaSwgaiArIDFdKTsKCQkJaWYgKGkgPCBuICYmIGogPCBuKSBlZGdlKFtpLCBqXSwgW2kgKyAxLCBqICsgMV0pOwoJCX0KCX0KfQoKZnVuY3Rpb24gZGlzYyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHA6IFB0LCByYWRpdXM6IG51bWJlciwgZmlsbDogc3RyaW5nKTogdm9pZCB7CglnLmZpbGxTdHlsZSA9IGZpbGw7CglnLmJlZ2luUGF0aCgpOwoJZy5hcmMocFswXSwgcFsxXSwgcmFkaXVzLCAwLCBNYXRoLlBJICogMik7CglnLmZpbGwoKTsKfQoKLy8gVGhlIGJsZW5kIHRyaWFuZ2xlOiBwICh0aGUgdmlldykgc3BsaXRzIGl0IGludG8gdGhyZWUgcGFydHMuIFRoZSBwYXJ0IG9wcG9zaXRlIGEgZnJhbWUgaGFzIHRoZSBhcmVhCi8vIG9mIHRoYXQgZnJhbWUncyB3ZWlnaHQgKGJhcnljZW50cmljIGNvb3JkaW5hdGVzKSwgc28gaXQgaXMgZmlsbGVkIHdpdGggdGhhdCBmcmFtZSdzIGNvbG9yLgpmdW5jdGlvbiB3ZWlnaHRUcmlhbmdsZShnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIGZyYW1lczogRnJhbWVbXSwgYXQ6IChmcjogRnJhbWUpID0+IFB0LCBwOiBQdCwgbGluZVdpZHRoOiBudW1iZXIpOiB2b2lkIHsKCWlmIChmcmFtZXMubGVuZ3RoIDwgMykgcmV0dXJuOwoJY29uc3QgcHRzID0gZnJhbWVzLm1hcChhdCk7Cglmb3IgKGxldCBrID0gMDsgayA8IDM7IGsrKykgewoJCWNvbnN0IGEgPSBwdHNbKGsgKyAxKSAlIDNdOwoJCWNvbnN0IGIgPSBwdHNbKGsgKyAyKSAlIDNdOwoJCWcuZmlsbFN0eWxlID0gZnJhbWVDb2xvcihrLCAwLjU1KTsKCQlnLmJlZ2luUGF0aCgpOwoJCWcubW92ZVRvKHBbMF0sIHBbMV0pOwoJCWcubGluZVRvKGFbMF0sIGFbMV0pOwoJCWcubGluZVRvKGJbMF0sIGJbMV0pOwoJCWcuY2xvc2VQYXRoKCk7CgkJZy5maWxsKCk7Cgl9CglnLnN0cm9rZVN0eWxlID0gSU5LOwoJZy5saW5lV2lkdGggPSBsaW5lV2lkdGg7CglnLmJlZ2luUGF0aCgpOwoJZy5tb3ZlVG8ocHRzWzBdWzBdLCBwdHNbMF1bMV0pOwoJZy5saW5lVG8ocHRzWzFdWzBdLCBwdHNbMV1bMV0pOwoJZy5saW5lVG8ocHRzWzJdWzBdLCBwdHNbMl1bMV0pOwoJZy5jbG9zZVBhdGgoKTsKCWcuc3Ryb2tlKCk7CglnLnN0cm9rZVN0eWxlID0gInJnYigyMzYgMjM0IDIyOCAvIDcwJSkiOwoJZy5saW5lV2lkdGggPSBsaW5lV2lkdGggKiAwLjY7Cglmb3IgKGNvbnN0IHEgb2YgcHRzKSB7CgkJZy5iZWdpblBhdGgoKTsKCQlnLm1vdmVUbyhwWzBdLCBwWzFdKTsKCQlnLmxpbmVUbyhxWzBdLCBxWzFdKTsKCQlnLnN0cm9rZSgpOwoJfQp9CgovLyB0aGUgdmlldyBwb2ludDogYSB3aGl0ZSBkaXNjIHdpdGggYSBkYXJrIHJpbmcKZnVuY3Rpb24gdmlld1BvaW50KGc6IENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgcDogUHQsIHJhZGl1czogbnVtYmVyKTogdm9pZCB7CglkaXNjKGcsIHAsIHJhZGl1cywgSU5LKTsKCWcuc3Ryb2tlU3R5bGUgPSBCQUNLRFJPUDsKCWcubGluZVdpZHRoID0gcmFkaXVzICogMC4zNTsKCWcuc3Ryb2tlKCk7Cn0KCm91dHB1dCA9IHsgSU5LLCBJTktfRkFJTlQsIEJBQ0tEUk9QLCBmcmFtZUNvbG9yLCBncmlkRWRnZXMsIGRpc2MsIHdlaWdodFRyaWFuZ2xlLCB2aWV3UG9pbnQgfTsK