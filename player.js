// Shared by the standard player and the separate collection.
function playerFrame(url,title) {
  const frame=document.createElement('iframe');
  frame.title=title;
  frame.sandbox='allow-scripts allow-same-origin allow-presentation';
  frame.allow='autoplay; fullscreen; encrypted-media; picture-in-picture';
  frame.referrerPolicy='origin';
  frame.src=url;
  return frame;
}
