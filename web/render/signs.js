// Each distinct sign gets a single 256 x 32 tile. Keep the slot numbers
// until a full rebuild so changing tower heights needs no canvas or upload.
const signSlots = new Map();

function uploadSigns() {
  const sheet = document.createElement('canvas');
  sheet.width = 2048;
  sheet.height = Math.max(1, Math.ceil(signSlots.size / 8)) * 32;
  const pen = sheet.getContext('2d');
  pen.fillStyle = '#fff';
  pen.font = 'bold 23px Consolas,monospace';
  pen.textAlign = 'center';
  for (const [text, slot] of signSlots) {
    pen.save();
    pen.translate((slot % 8) * 256 + 128, Math.floor(slot / 8) * 32 + 24);
    pen.scale(Math.min(5, 225 / Math.max(1, pen.measureText(text).width)), 1);
    pen.fillText(text, 0, 0, 246);
    pen.restore();
  }
  gl.activeTexture(gl.TEXTURE2);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet);
}
