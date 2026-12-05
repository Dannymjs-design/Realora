// 1.35 — the live numbers' colours (the time left and the projection, g-a…g-f) and the data the ticker colours them from
// (data-o: the stretch's whole length; data-l / -dr / -u: the line, its direction, its scale; data-r: the reading's own number on
// the Projections tab; data-bk: the calm band's memory key). Older tests that read the live line's HTML by its exact shape take
// these out first, so each still checks what it checked; tests/v135_unit.js checks them. 1.38 adds data-g (the glide's key) and
// data-hd / data-hs (a count from Real's box, held between box reads) and data-go (what is left of a glide): taken out too — tests/v138_unit.js checks them.
const n135 = h => String(h).replace(/ data-g="[^"]*"/g, '').replace(/ data-go="[^"]*"/g, '').replace(/ data-hd="1" data-hs="[^"]*"/g, '').replace(/ data-o="[^"]*"/g, '').replace(/ data-l="[^"]*" data-dr="[^"]*" data-u="[^"]*"/g, '').replace(/ data-d="1" data-r="[^"]*"/g, ' data-d="1"').replace(/ data-bk="[^"]*"/g, '').replace(/ class="(lc|lp|lp pv) g-[abcdf]"/g, ' class="$1"').replace(/<span class="g-[abcdf]">([^<]*)<\/span> left/g, '$1 left');
module.exports = { n135 };
