// A local privacy lock. The encrypted file is public and permits offline guesses.
const Collection = (() => {
  const bytes = new TextEncoder();
  const decode = value => Uint8Array.from(atob(value), c => c.charCodeAt(0));
  async function keyFor(user, password, salt, usage) {
    const material = await crypto.subtle.importKey('raw',
      bytes.encode(JSON.stringify([user.trim(), password])), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({name:'PBKDF2', salt, iterations:1000000, hash:'SHA-256'},
      material, {name:'AES-GCM', length:256}, false, [usage]);
  }
  async function unlock(file, user, password) {
    const key = await keyFor(user, password, decode(file.salt), 'decrypt');
    const plain = await crypto.subtle.decrypt({name:'AES-GCM', iv:decode(file.iv)}, key, decode(file.data));
    return JSON.parse(new TextDecoder().decode(plain));
  }
  function fromMeta(meta, id) {
    const tmdb = Number(meta?.moviedb_id);
    if (!/^tt\d{6,12}$/.test(id) || meta?.id!==id || meta.type!=='movie' ||
        !meta.name || !Number.isSafeInteger(tmdb) || tmdb<1) return null;
    return {id, tmdb, title:meta.name, year:String(meta.year||meta.releaseInfo||'').slice(0,4),
      runtime:meta.runtime||'', genres:(meta.genres||[]).filter(g=>g!=='Adult')};
  }
  return {unlock, fromMeta, keyFor};
})();
if (typeof module!=='undefined') module.exports=Collection;
