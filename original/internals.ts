// Internals: a strip of live panels under the scene that show what the impostor shader is doing right
// now, step by step: the camera on the capture dome, the 3 frames picked in the atlas and their weights,
// where the quad reads frame A and how depth moves it, how well the frames agree, and the result on the
// strip mesh. Each panel is its own script in /Internals/panels; they all draw from one CPU mirror of the
// shader (/Internals/mirror.ts) evaluated once per update for the current camera and toggles.
//
// main.ts calls mount() and adds the returned element to its UI root.

                                     
                                  
                                                                          
                                                
                              
                                   
                                                                                                       
              
               
                                                                      
                                          
  
               
                                                 
                                                                
                             
  
                     
                  
                     
                   
                    
                                                          
                                      
                         
  

const mirror = require("/Internals/mirror.ts")          ;
const panels          = [
	require("/Internals/panels/DomePanel.ts")         ,
	require("/Internals/panels/AtlasPanel.ts")         ,
	require("/Internals/panels/DepthPanel.ts")         ,
	require("/Internals/panels/OverlapPanel.ts")         ,
	require("/Internals/panels/ResultPanel.ts")         ,
];

const CANVAS_SIZE = 320; // backing pixels per panel (about 2x its CSS size)
const QUAD_SIZE = 100; // CPU render of the quad for the agreement and result panels (about 10 ms)
const DRAW_INTERVAL = 1 / 24;
const CAPTION_INTERVAL = 0.15;

function mount(options              )                           {
	const { div, figure, canvas, figcaption, span } = van.tags;

	const slots = panels.map((panel       ) => {
		const surface = canvas({ class: "imp-int-canvas", width: CANVAS_SIZE, height: CANVAS_SIZE })                     ;
		const first = van.state("");
		const second = van.state("");
		const element = figure(
			{ class: "imp-int-panel", role: "img", "aria-label": panel.label },
			div({ class: "imp-int-view" }, surface),
			figcaption({ class: "imp-int-caption" }, span(first), span(second)),
		);
		return { panel, g: surface.getContext("2d")                            , first, second, element };
	});

	const ready = van.state(false);
	const element = div(
		{
			class: "imp-int",
			"data-ready": () => (ready.val ? "true" : "false"),
			"data-mesh": () => (options.meshRef.val ? "true" : "false"),
		},
		slots.map((slot) => slot.element),
	);

	let atlas               = null;
	mirror
		.loadAtlas()
		.then((loaded       ) => {
			atlas = loaded;
			ready.val = true;
		})
		.catch((error         ) => console.warn("Internals: could not load the impostor atlases", error));

	const camera = new THREE.Vector3();
	let sinceDraw = DRAW_INTERVAL;
	let sinceCaption = CAPTION_INTERVAL;

	world.ctx.on(ThreeContextEvents.Update, () => {
		const dt = world.ctx.getDeltaTime();
		sinceDraw += dt;
		sinceCaption += dt;
		if (!atlas || sinceDraw < DRAW_INTERVAL || element.offsetParent === null) return;
		sinceDraw = 0;
		const target = options.target();
		if (!target) return;

		world.ctx.camera.getWorldPosition(camera);
		target.worldToLocal(camera);
		const view = mirror.makeView([camera.x, camera.y, camera.z], {
			blend: options.blend.val,
			parallax: options.parallax.val,
			strips: options.strips.val,
		});
		const state             = {
			view,
			atlas,
			quad: mirror.renderQuad(view, atlas, QUAD_SIZE),
			mesh: options.meshRef.val,
			meshTriangles: options.meshTriangles(),
		};
		for (const slot of slots) {
			slot.g.clearRect(0, 0, CANVAS_SIZE, CANVAS_SIZE);
			slot.panel.draw(slot.g, CANVAS_SIZE, state);
		}
		if (sinceCaption >= CAPTION_INTERVAL) {
			sinceCaption = 0;
			for (const slot of slots) {
				const [first, second] = slot.panel.caption(state);
				slot.first.val = first;
				slot.second.val = second;
			}
		}
	});

	return { element };
}

output = { mount };

//# kvy-ts-source=Ly8gSW50ZXJuYWxzOiBhIHN0cmlwIG9mIGxpdmUgcGFuZWxzIHVuZGVyIHRoZSBzY2VuZSB0aGF0IHNob3cgd2hhdCB0aGUgaW1wb3N0b3Igc2hhZGVyIGlzIGRvaW5nIHJpZ2h0Ci8vIG5vdywgc3RlcCBieSBzdGVwOiB0aGUgY2FtZXJhIG9uIHRoZSBjYXB0dXJlIGRvbWUsIHRoZSAzIGZyYW1lcyBwaWNrZWQgaW4gdGhlIGF0bGFzIGFuZCB0aGVpciB3ZWlnaHRzLAovLyB3aGVyZSB0aGUgcXVhZCByZWFkcyBmcmFtZSBBIGFuZCBob3cgZGVwdGggbW92ZXMgaXQsIGhvdyB3ZWxsIHRoZSBmcmFtZXMgYWdyZWUsIGFuZCB0aGUgcmVzdWx0IG9uIHRoZQovLyBzdHJpcCBtZXNoLiBFYWNoIHBhbmVsIGlzIGl0cyBvd24gc2NyaXB0IGluIC9JbnRlcm5hbHMvcGFuZWxzOyB0aGV5IGFsbCBkcmF3IGZyb20gb25lIENQVSBtaXJyb3Igb2YgdGhlCi8vIHNoYWRlciAoL0ludGVybmFscy9taXJyb3IudHMpIGV2YWx1YXRlZCBvbmNlIHBlciB1cGRhdGUgZm9yIHRoZSBjdXJyZW50IGNhbWVyYSBhbmQgdG9nZ2xlcy4KLy8KLy8gbWFpbi50cyBjYWxscyBtb3VudCgpIGFuZCBhZGRzIHRoZSByZXR1cm5lZCBlbGVtZW50IHRvIGl0cyBVSSByb290LgoKdHlwZSBWZWMzID0gW251bWJlciwgbnVtYmVyLCBudW1iZXJdOwp0eXBlIEJvb2xTdGF0ZSA9IHsgdmFsOiBib29sZWFuIH07CnR5cGUgVmlld09wdGlvbnMgPSB7IGJsZW5kOiBib29sZWFuOyBwYXJhbGxheDogYm9vbGVhbjsgc3RyaXBzOiBib29sZWFuIH07CnR5cGUgVmlldyA9IFZpZXdPcHRpb25zICYgeyBmcmFtZXM6IHVua25vd25bXSB9Owp0eXBlIEF0bGFzID0geyBzaXplOiBudW1iZXIgfTsKdHlwZSBRdWFkUmVuZGVyID0geyBzaXplOiBudW1iZXIgfTsKdHlwZSBQYW5lbFN0YXRlID0geyB2aWV3OiBWaWV3OyBhdGxhczogQXRsYXM7IHF1YWQ6IFF1YWRSZW5kZXI7IG1lc2g6IGJvb2xlYW47IG1lc2hUcmlhbmdsZXM6IG51bWJlciB9Owp0eXBlIFBhbmVsID0gewoJbGFiZWw6IHN0cmluZzsKCWRyYXcoZzogQ2FudmFzUmVuZGVyaW5nQ29udGV4dDJELCBzaXplOiBudW1iZXIsIHM6IFBhbmVsU3RhdGUpOiB2b2lkOwoJY2FwdGlvbihzOiBQYW5lbFN0YXRlKTogW3N0cmluZywgc3RyaW5nXTsKfTsKdHlwZSBNaXJyb3IgPSB7CgltYWtlVmlldyhjYW06IFZlYzMsIG9wdGlvbnM6IFZpZXdPcHRpb25zKTogVmlldzsKCXJlbmRlclF1YWQodmlldzogVmlldywgYXRsYXM6IEF0bGFzLCBzaXplOiBudW1iZXIpOiBRdWFkUmVuZGVyOwoJbG9hZEF0bGFzKCk6IFByb21pc2U8QXRsYXM+Owp9Owp0eXBlIE1vdW50T3B0aW9ucyA9IHsKCWJsZW5kOiBCb29sU3RhdGU7CglwYXJhbGxheDogQm9vbFN0YXRlOwoJc3RyaXBzOiBCb29sU3RhdGU7CgltZXNoUmVmOiBCb29sU3RhdGU7CgkvLyB0aGUgaW1wb3N0b3Igb2JqZWN0IChpdHMgb2JqZWN0IHNwYWNlIGlzIHRoZSBzaGFkZXIncykKCXRhcmdldCgpOiBUSFJFRS5PYmplY3QzRCB8IHVuZGVmaW5lZDsKCW1lc2hUcmlhbmdsZXMoKTogbnVtYmVyOwp9OwoKY29uc3QgbWlycm9yID0gcmVxdWlyZSgiL0ludGVybmFscy9taXJyb3IudHMiKSBhcyBNaXJyb3I7CmNvbnN0IHBhbmVsczogUGFuZWxbXSA9IFsKCXJlcXVpcmUoIi9JbnRlcm5hbHMvcGFuZWxzL0RvbWVQYW5lbC50cyIpIGFzIFBhbmVsLAoJcmVxdWlyZSgiL0ludGVybmFscy9wYW5lbHMvQXRsYXNQYW5lbC50cyIpIGFzIFBhbmVsLAoJcmVxdWlyZSgiL0ludGVybmFscy9wYW5lbHMvRGVwdGhQYW5lbC50cyIpIGFzIFBhbmVsLAoJcmVxdWlyZSgiL0ludGVybmFscy9wYW5lbHMvT3ZlcmxhcFBhbmVsLnRzIikgYXMgUGFuZWwsCglyZXF1aXJlKCIvSW50ZXJuYWxzL3BhbmVscy9SZXN1bHRQYW5lbC50cyIpIGFzIFBhbmVsLApdOwoKY29uc3QgQ0FOVkFTX1NJWkUgPSAzMjA7IC8vIGJhY2tpbmcgcGl4ZWxzIHBlciBwYW5lbCAoYWJvdXQgMnggaXRzIENTUyBzaXplKQpjb25zdCBRVUFEX1NJWkUgPSAxMDA7IC8vIENQVSByZW5kZXIgb2YgdGhlIHF1YWQgZm9yIHRoZSBhZ3JlZW1lbnQgYW5kIHJlc3VsdCBwYW5lbHMgKGFib3V0IDEwIG1zKQpjb25zdCBEUkFXX0lOVEVSVkFMID0gMSAvIDI0Owpjb25zdCBDQVBUSU9OX0lOVEVSVkFMID0gMC4xNTsKCmZ1bmN0aW9uIG1vdW50KG9wdGlvbnM6IE1vdW50T3B0aW9ucyk6IHsgZWxlbWVudDogSFRNTEVsZW1lbnQgfSB7Cgljb25zdCB7IGRpdiwgZmlndXJlLCBjYW52YXMsIGZpZ2NhcHRpb24sIHNwYW4gfSA9IHZhbi50YWdzOwoKCWNvbnN0IHNsb3RzID0gcGFuZWxzLm1hcCgocGFuZWw6IFBhbmVsKSA9PiB7CgkJY29uc3Qgc3VyZmFjZSA9IGNhbnZhcyh7IGNsYXNzOiAiaW1wLWludC1jYW52YXMiLCB3aWR0aDogQ0FOVkFTX1NJWkUsIGhlaWdodDogQ0FOVkFTX1NJWkUgfSkgYXMgSFRNTENhbnZhc0VsZW1lbnQ7CgkJY29uc3QgZmlyc3QgPSB2YW4uc3RhdGUoIiIpOwoJCWNvbnN0IHNlY29uZCA9IHZhbi5zdGF0ZSgiIik7CgkJY29uc3QgZWxlbWVudCA9IGZpZ3VyZSgKCQkJeyBjbGFzczogImltcC1pbnQtcGFuZWwiLCByb2xlOiAiaW1nIiwgImFyaWEtbGFiZWwiOiBwYW5lbC5sYWJlbCB9LAoJCQlkaXYoeyBjbGFzczogImltcC1pbnQtdmlldyIgfSwgc3VyZmFjZSksCgkJCWZpZ2NhcHRpb24oeyBjbGFzczogImltcC1pbnQtY2FwdGlvbiIgfSwgc3BhbihmaXJzdCksIHNwYW4oc2Vjb25kKSksCgkJKTsKCQlyZXR1cm4geyBwYW5lbCwgZzogc3VyZmFjZS5nZXRDb250ZXh0KCIyZCIpIGFzIENhbnZhc1JlbmRlcmluZ0NvbnRleHQyRCwgZmlyc3QsIHNlY29uZCwgZWxlbWVudCB9OwoJfSk7CgoJY29uc3QgcmVhZHkgPSB2YW4uc3RhdGUoZmFsc2UpOwoJY29uc3QgZWxlbWVudCA9IGRpdigKCQl7CgkJCWNsYXNzOiAiaW1wLWludCIsCgkJCSJkYXRhLXJlYWR5IjogKCkgPT4gKHJlYWR5LnZhbCA/ICJ0cnVlIiA6ICJmYWxzZSIpLAoJCQkiZGF0YS1tZXNoIjogKCkgPT4gKG9wdGlvbnMubWVzaFJlZi52YWwgPyAidHJ1ZSIgOiAiZmFsc2UiKSwKCQl9LAoJCXNsb3RzLm1hcCgoc2xvdCkgPT4gc2xvdC5lbGVtZW50KSwKCSk7CgoJbGV0IGF0bGFzOiBBdGxhcyB8IG51bGwgPSBudWxsOwoJbWlycm9yCgkJLmxvYWRBdGxhcygpCgkJLnRoZW4oKGxvYWRlZDogQXRsYXMpID0+IHsKCQkJYXRsYXMgPSBsb2FkZWQ7CgkJCXJlYWR5LnZhbCA9IHRydWU7CgkJfSkKCQkuY2F0Y2goKGVycm9yOiB1bmtub3duKSA9PiBjb25zb2xlLndhcm4oIkludGVybmFsczogY291bGQgbm90IGxvYWQgdGhlIGltcG9zdG9yIGF0bGFzZXMiLCBlcnJvcikpOwoKCWNvbnN0IGNhbWVyYSA9IG5ldyBUSFJFRS5WZWN0b3IzKCk7CglsZXQgc2luY2VEcmF3ID0gRFJBV19JTlRFUlZBTDsKCWxldCBzaW5jZUNhcHRpb24gPSBDQVBUSU9OX0lOVEVSVkFMOwoKCXdvcmxkLmN0eC5vbihUaHJlZUNvbnRleHRFdmVudHMuVXBkYXRlLCAoKSA9PiB7CgkJY29uc3QgZHQgPSB3b3JsZC5jdHguZ2V0RGVsdGFUaW1lKCk7CgkJc2luY2VEcmF3ICs9IGR0OwoJCXNpbmNlQ2FwdGlvbiArPSBkdDsKCQlpZiAoIWF0bGFzIHx8IHNpbmNlRHJhdyA8IERSQVdfSU5URVJWQUwgfHwgZWxlbWVudC5vZmZzZXRQYXJlbnQgPT09IG51bGwpIHJldHVybjsKCQlzaW5jZURyYXcgPSAwOwoJCWNvbnN0IHRhcmdldCA9IG9wdGlvbnMudGFyZ2V0KCk7CgkJaWYgKCF0YXJnZXQpIHJldHVybjsKCgkJd29ybGQuY3R4LmNhbWVyYS5nZXRXb3JsZFBvc2l0aW9uKGNhbWVyYSk7CgkJdGFyZ2V0LndvcmxkVG9Mb2NhbChjYW1lcmEpOwoJCWNvbnN0IHZpZXcgPSBtaXJyb3IubWFrZVZpZXcoW2NhbWVyYS54LCBjYW1lcmEueSwgY2FtZXJhLnpdLCB7CgkJCWJsZW5kOiBvcHRpb25zLmJsZW5kLnZhbCwKCQkJcGFyYWxsYXg6IG9wdGlvbnMucGFyYWxsYXgudmFsLAoJCQlzdHJpcHM6IG9wdGlvbnMuc3RyaXBzLnZhbCwKCQl9KTsKCQljb25zdCBzdGF0ZTogUGFuZWxTdGF0ZSA9IHsKCQkJdmlldywKCQkJYXRsYXMsCgkJCXF1YWQ6IG1pcnJvci5yZW5kZXJRdWFkKHZpZXcsIGF0bGFzLCBRVUFEX1NJWkUpLAoJCQltZXNoOiBvcHRpb25zLm1lc2hSZWYudmFsLAoJCQltZXNoVHJpYW5nbGVzOiBvcHRpb25zLm1lc2hUcmlhbmdsZXMoKSwKCQl9OwoJCWZvciAoY29uc3Qgc2xvdCBvZiBzbG90cykgewoJCQlzbG90LmcuY2xlYXJSZWN0KDAsIDAsIENBTlZBU19TSVpFLCBDQU5WQVNfU0laRSk7CgkJCXNsb3QucGFuZWwuZHJhdyhzbG90LmcsIENBTlZBU19TSVpFLCBzdGF0ZSk7CgkJfQoJCWlmIChzaW5jZUNhcHRpb24gPj0gQ0FQVElPTl9JTlRFUlZBTCkgewoJCQlzaW5jZUNhcHRpb24gPSAwOwoJCQlmb3IgKGNvbnN0IHNsb3Qgb2Ygc2xvdHMpIHsKCQkJCWNvbnN0IFtmaXJzdCwgc2Vjb25kXSA9IHNsb3QucGFuZWwuY2FwdGlvbihzdGF0ZSk7CgkJCQlzbG90LmZpcnN0LnZhbCA9IGZpcnN0OwoJCQkJc2xvdC5zZWNvbmQudmFsID0gc2Vjb25kOwoJCQl9CgkJfQoJfSk7CgoJcmV0dXJuIHsgZWxlbWVudCB9Owp9CgpvdXRwdXQgPSB7IG1vdW50IH07Cg==