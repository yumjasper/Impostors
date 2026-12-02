// Panel 3: do the frames agree? Each active frame, already moved onto the quad you see, is drawn in its
// own color where it passes the alpha test on its own; the colors add up. White = every frame shows the
// tree there; a colored fringe = only some do, which the blend turns into a ghost.

                                                                      
                           
                                
                                                   

let buffer                         = null;

output = {
	label: "Frame agreement: the 3 frames' coverage on the quad, added",
	draw(g                          , size        , s            )       {
		const q = s.quad;
		if (!buffer || buffer.width !== q.size) buffer = new OffscreenCanvas(q.size, q.size);
		(buffer.getContext("2d")                                     ).putImageData(q.cover, 0, 0);
		g.fillStyle = "rgb(0 0 0)";
		g.fillRect(0, 0, size, size);
		g.imageSmoothingEnabled = true;
		g.drawImage(buffer, 0, 0, size, size);
	},
	caption(s            )                   {
		const n = s.view.frames.filter((fr       ) => fr.w > 0.005).length;
		return [`overlap ${Math.round(s.quad.overlap * 100)} %`, n === 1 ? "1 frame" : `${n} frames`];
	},
};

//# kvy-ts-source=Ly8gUGFuZWwgMzogZG8gdGhlIGZyYW1lcyBhZ3JlZT8gRWFjaCBhY3RpdmUgZnJhbWUsIGFscmVhZHkgbW92ZWQgb250byB0aGUgcXVhZCB5b3Ugc2VlLCBpcyBkcmF3biBpbiBpdHMKLy8gb3duIGNvbG9yIHdoZXJlIGl0IHBhc3NlcyB0aGUgYWxwaGEgdGVzdCBvbiBpdHMgb3duOyB0aGUgY29sb3JzIGFkZCB1cC4gV2hpdGUgPSBldmVyeSBmcmFtZSBzaG93cyB0aGUKLy8gdHJlZSB0aGVyZTsgYSBjb2xvcmVkIGZyaW5nZSA9IG9ubHkgc29tZSBkbywgd2hpY2ggdGhlIGJsZW5kIHR1cm5zIGludG8gYSBnaG9zdC4KCnR5cGUgUXVhZFJlbmRlciA9IHsgc2l6ZTogbnVtYmVyOyBjb3ZlcjogSW1hZ2VEYXRhOyBvdmVybGFwOiBudW1iZXIgfTsKdHlwZSBGcmFtZSA9IHsgdzogbnVtYmVyIH07CnR5cGUgVmlldyA9IHsgZnJhbWVzOiBGcmFtZVtdIH07CnR5cGUgUGFuZWxTdGF0ZSA9IHsgdmlldzogVmlldzsgcXVhZDogUXVhZFJlbmRlciB9OwoKbGV0IGJ1ZmZlcjogT2Zmc2NyZWVuQ2FudmFzIHwgbnVsbCA9IG51bGw7CgpvdXRwdXQgPSB7CglsYWJlbDogIkZyYW1lIGFncmVlbWVudDogdGhlIDMgZnJhbWVzJyBjb3ZlcmFnZSBvbiB0aGUgcXVhZCwgYWRkZWQiLAoJZHJhdyhnOiBDYW52YXNSZW5kZXJpbmdDb250ZXh0MkQsIHNpemU6IG51bWJlciwgczogUGFuZWxTdGF0ZSk6IHZvaWQgewoJCWNvbnN0IHEgPSBzLnF1YWQ7CgkJaWYgKCFidWZmZXIgfHwgYnVmZmVyLndpZHRoICE9PSBxLnNpemUpIGJ1ZmZlciA9IG5ldyBPZmZzY3JlZW5DYW52YXMocS5zaXplLCBxLnNpemUpOwoJCShidWZmZXIuZ2V0Q29udGV4dCgiMmQiKSBhcyBPZmZzY3JlZW5DYW52YXNSZW5kZXJpbmdDb250ZXh0MkQpLnB1dEltYWdlRGF0YShxLmNvdmVyLCAwLCAwKTsKCQlnLmZpbGxTdHlsZSA9ICJyZ2IoMCAwIDApIjsKCQlnLmZpbGxSZWN0KDAsIDAsIHNpemUsIHNpemUpOwoJCWcuaW1hZ2VTbW9vdGhpbmdFbmFibGVkID0gdHJ1ZTsKCQlnLmRyYXdJbWFnZShidWZmZXIsIDAsIDAsIHNpemUsIHNpemUpOwoJfSwKCWNhcHRpb24oczogUGFuZWxTdGF0ZSk6IFtzdHJpbmcsIHN0cmluZ10gewoJCWNvbnN0IG4gPSBzLnZpZXcuZnJhbWVzLmZpbHRlcigoZnI6IEZyYW1lKSA9PiBmci53ID4gMC4wMDUpLmxlbmd0aDsKCQlyZXR1cm4gW2BvdmVybGFwICR7TWF0aC5yb3VuZChzLnF1YWQub3ZlcmxhcCAqIDEwMCl9ICVgLCBuID09PSAxID8gIjEgZnJhbWUiIDogYCR7bn0gZnJhbWVzYF07Cgl9LAp9Owo=