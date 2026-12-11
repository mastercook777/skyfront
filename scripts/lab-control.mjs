// Expand the real native disclosure before a scripted interaction. Do not unhide mode-restricted controls.
export async function labControl(page,selector){const control=page.locator(selector);await control.evaluate(n=>{for(let p=n.parentElement;p;p=p.parentElement){if(p instanceof HTMLDetailsElement)p.open=true;}});return control;}
