// Panel 4: the result. The quad after the blend and the alpha test, inside the strip mesh it is drawn
// on (the faint square is the full quad the strips replace).

                                                                     
                                                                                     
                                                                                         

const WIRE = "rgb(127 224 176 / 90%)";

let buffer                         = null;

output = {
	label: "Result: the blended quad and its strip mesh",
	draw(g                          , size        , s            )       {
		const k = size / 320;
		const q = s.quad;
		if (!buffer || buffer.width !== q.size) buffer = new OffscreenCanvas(q.size, q.size);
		(buffer.getContext("2d")                                     ).putImageData(q.color, 0, 0);
		const pad = 10 * k;
		const inner = size - 2 * pad;
		g.strokeStyle = "rgb(236 234 228 / 14%)";
		g.lineWidth = 1.2 * k;
		g.strokeRect(pad, pad, inner, inner);
		g.imageSmoothingEnabled = true;
		g.drawImage(buffer, pad, pad, inner, inner);
		if (!s.view.strips) return;
		// two triangles per strip, as in the mesh
		g.strokeStyle = WIRE;
		g.lineWidth = 1.4 * k;
		s.view.rows.forEach((b                         , row        ) => {
			if (!b) return;
			const left = pad + b[0] * inner;
			const right = pad + b[1] * inner;
			const top = pad + (1 - (row + 1) / 8) * inner;
			const bottom = pad + (1 - row / 8) * inner;
			g.beginPath();
			g.rect(left, top, right - left, bottom - top);
			g.moveTo(left, bottom);
			g.lineTo(right, top);
			g.stroke();
		});
	},
	caption(s            )                   {
		if (s.mesh) return ["source mesh", `${Math.round(s.meshTriangles).toLocaleString("en-US")} triangles`];
		return [`quad ${Math.round(s.view.quadArea * 100)} %`, `filled ${Math.round(s.quad.filled * 100)} %`];
	},
};

//# kvy-ts-source=Ly8gUGFuZWwgNDogdGhlIHJlc3VsdC4gVGhlIHF1YWQgYWZ0ZXIgdGhlIGJsZW5kIGFuZCB0aGUgYWxwaGEgdGVzdCwgaW5zaWRlIHRoZSBzdHJpcCBtZXNoIGl0IGlzIGRyYXduCi8vIG9uICh0aGUgZmFpbnQgc3F1YXJlIGlzIHRoZSBmdWxsIHF1YWQgdGhlIHN0cmlwcyByZXBsYWNlKS4KCnR5cGUgUXVhZFJlbmRlciA9IHsgc2l6ZTogbnVtYmVyOyBjb2xvcjogSW1hZ2VEYXRhOyBmaWxsZWQ6IG51bWJlciB9Owp0eXBlIFZpZXcgPSB7IHN0cmlwczogYm9vbGVhbjsgcm93czogKFtudW1iZXIsIG51bWJlcl0gfCBudWxsKVtdOyBxdWFkQXJlYTogbnVtYmVyIH07CnR5cGUgUGFuZWxTdGF0ZSA9IHsgdmlldzogVmlldzsgcXVhZDogUXVhZFJlbmRlcjsgbWVzaDogYm9vbGVhbjsgbWVzaFRyaWFuZ2xlczogbnVtYmVyIH07Cgpjb25zdCBXSVJFID0gInJnYigxMjcgMjI0IDE3NiAvIDkwJSkiOwoKbGV0IGJ1ZmZlcjogT2Zmc2NyZWVuQ2FudmFzIHwgbnVsbCA9IG51bGw7CgpvdXRwdXQgPSB7CglsYWJlbDogIlJlc3VsdDogdGhlIGJsZW5kZWQgcXVhZCBhbmQgaXRzIHN0cmlwIG1lc2giLAoJZHJhdyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpemU6IG51bWJlciwgczogUGFuZWxTdGF0ZSk6IHZvaWQgewoJCWNvbnN0IGsgPSBzaXplIC8gMzIwOwoJCWNvbnN0IHEgPSBzLnF1YWQ7CgkJaWYgKCFidWZmZXIgfHwgYnVmZmVyLndpZHRoICE9PSBxLnNpemUpIGJ1ZmZlciA9IG5ldyBPZmZzY3JlZW5DYW52YXMocS5zaXplLCBxLnNpemUpOwoJCShidWZmZXIuZ2V0Q29udGV4dCgiMmQiKSBhcyBPZmZzY3JlZW5DYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpLnB1dEltYWdlRGF0YShxLmNvbG9yLCAwLCAwKTsKCQljb25zdCBwYWQgPSAxMCAqIGs7CgkJY29uc3QgaW5uZXIgPSBzaXplIC0gMiAqIHBhZDsKCQlnLnN0cm9rZVN0eWxlID0gInJnYigyMzYgMjM0IDIyOCAvIDE0JSkiOwoJCWcubGluZVdpZHRoID0gMS4yICogazsKCQlnLnN0cm9rZVJlY3QocGFkLCBwYWQsIGlubmVyLCBpbm5lcik7CgkJZy5pbWFnZVNtb290aGluZ0VuYWJsZWQgPSB0cnVlOwoJCWcuZHJhd0ltYWdlKGJ1ZmZlciwgcGFkLCBwYWQsIGlubmVyLCBpbm5lcik7CgkJaWYgKCFzLnZpZXcuc3RyaXBzKSByZXR1cm47CgkJLy8gdHdvIHRyaWFuZ2xlcyBwZXIgc3RyaXAsIGFzIGluIHRoZSBtZXNoCgkJZy5zdHJva2VTdHlsZSA9IFdJUkU7CgkJZy5saW5lV2lkdGggPSAxLjQgKiBrOwoJCXMudmlldy5yb3dzLmZvckVhY2goKGI6IFtudW1iZXIsIG51bWJlcl0gfCBudWxsLCByb3c6IG51bWJlcikgPT4gewoJCQlpZiAoIWIpIHJldHVybjsKCQkJY29uc3QgbGVmdCA9IHBhZCArIGJbMF0gKiBpbm5lcjsKCQkJY29uc3QgcmlnaHQgPSBwYWQgKyBiWzFdICogaW5uZXI7CgkJCWNvbnN0IHRvcCA9IHBhZCArICgxIC0gKHJvdyArIDEpIC8gOCkgKiBpbm5lcjsKCQkJY29uc3QgYm90dG9tID0gcGFkICsgKDEgLSByb3cgLyA4KSAqIGlubmVyOwoJCQlnLmJlZ2luUGF0aCgpOwoJCQlnLnJlY3QobGVmdCwgdG9wLCByaWdodCAtIGxlZnQsIGJvdHRvbSAtIHRvcCk7CgkJCWcubW92ZVRvKGxlZnQsIGJvdHRvbSk7CgkJCWcubGluZVRvKHJpZ2h0LCB0b3ApOwoJCQlnLnN0cm9rZSgpOwoJCX0pOwoJfSwKCWNhcHRpb24oczogUGFuZWxTdGF0ZSk6IFtzdHJpbmcsIHN0cmluZ10gewoJCWlmIChzLm1lc2gpIHJldHVybiBbInNvdXJjZSBtZXNoIiwgYCR7TWF0aC5yb3VuZChzLm1lc2hUcmlhbmdsZXMpLnRvTG9jYWxlU3RyaW5nKCJlbi1VUyIpfSB0cmlhbmdsZXNgXTsKCQlyZXR1cm4gW2BxdWFkICR7TWF0aC5yb3VuZChzLnZpZXcucXVhZEFyZWEgKiAxMDApfSAlYCwgYGZpbGxlZCAke01hdGgucm91bmQocy5xdWFkLmZpbGxlZCAqIDEwMCl9ICVgXTsKCX0sCn07Cg==