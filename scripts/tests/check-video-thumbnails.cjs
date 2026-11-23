const assert = require('node:assert/strict');
const { parseVideo } = require('../../src/lib/video.ts');
const yt = 'dQw4w9WgXcQ';
for (const url of [
  `https://www.youtube.com/watch?v=${yt}`,
  `https://youtube.com/watch?si=abc&v=${yt}&feature=share`,
  `https://m.youtube.com/watch?v=${yt}`,
  `https://youtu.be/${yt}?si=abc`,
  `https://www.youtube.com/shorts/${yt}`,
  `https://www.youtube.com/live/${yt}?feature=share`,
  `https://www.youtube-nocookie.com/embed/${yt}`,
]) {
  const v = parseVideo(url);
  assert.equal(v.id, yt, url);
  assert.equal(v.thumbnail, `https://img.youtube.com/vi/${yt}/hqdefault.jpg`);
  assert.equal(v.embedUrl, `https://www.youtube.com/embed/${yt}`);
}
assert.equal(parseVideo('https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ').provider,'unknown');
assert.equal(parseVideo('javascript:alert(1)').provider,'unknown');
assert.equal(parseVideo('https://vimeo.com/12345678').provider,'vimeo');
assert.equal(parseVideo('not a url').provider,'unknown');
console.log('Original YouTube thumbnails: watch, shared links, Shorts, live and privacy embed validated.');
