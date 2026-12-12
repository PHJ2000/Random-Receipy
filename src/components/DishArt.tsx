import { memo, useId } from 'react'

// Top-down kitchen illustrations. All marks are local SVG, never a remote image.
const greens = ['#286245', '#5d8b37', '#89ab48', '#b5c858']
const browns = ['#89472c', '#b96b3e', '#80422d', '#c98552']
const reds = ['#b6381f', '#e85924', '#f08a38', '#e54b20']
const paper = ['#fffaf0', '#f5edd3', '#fff9eb', '#f9e4ad']
const gold = ['#ffb428', '#fbd358', '#f1a227', '#ffe19a']
const tile = (color: string[], i: number) => color[Math.abs(i) % color.length]
const sequence = (n: number) => Array.from({ length: n }, (_, i) => i)
const hash = (n: number) => Math.abs(Math.sin(n * 27.817 + 6.72) * 2465) % 1

function pieces(n: number, colors: string[], w: number, h: number, spread = 78, r = 3, seed = 1) {
  return sequence(n).map((i) => {
    const u = i + seed
    const t = u * 2.399
    const dist = Math.sqrt((i + 1) / n) * spread
    return (
      <rect
        key={i}
        x={-w / 2}
        y={-h / 2}
        width={w}
        height={h}
        rx={r}
        transform={`translate(${Math.cos(t) * dist} ${Math.sin(t) * dist}) rotate(${hash(u) * 150}) scale(${0.73 + hash(u + 6) * 0.5})`}
        fill={tile(colors, u)}
      />
    )
  })
}
function Scallions({ count = 9 }: { count?: number }) {
  return (
    <g>
      {sequence(count).map((i) => (
        <ellipse
          key={i}
          cx={((i % 3) - 1) * 12 + 3}
          cy={16 + i * 3.1}
          rx="5"
          ry="3.4"
          fill="#d3e7a1"
          stroke={tile(greens, i)}
          strokeWidth="2.5"
          transform={`rotate(${i * 62})`}
        />
      ))}
    </g>
  )
}
function Egg() {
  return (
    <g transform="rotate(-16)">
      <path
        d="M-46 -13Q-39 -42 -13 -41C7 -39 11 -51 32 -33S50 1 42 16Q28 40 2 39C-6 39 -33 50 -44 22Q-49 4 -46 -13Z"
        fill="#904b23"
        opacity=".27"
        transform="translate(1 4)"
      />
      <path
        d="M-46 -13Q-39 -42 -13 -41C7 -39 11 -51 32 -33S50 1 42 16Q28 40 2 39C-6 39 -33 50 -44 22Q-49 4 -46 -13Z"
        fill="#fffef6"
        stroke="#f9d99a"
        strokeWidth="1.4"
      />
      <ellipse cx="0" cy="0" rx="23" ry="22" fill="#e8860f" />
      <ellipse cx="-1" cy="-2" rx="22" ry="21" fill="#ffb512" />
      <path d="M-15 -6Q-12 -15 0 -16" fill="none" stroke="#ffdf65" strokeLinecap="round" strokeWidth="5" />
    </g>
  )
}
function Bibim() {
  return (
    <>
      <circle r="88" fill="#f6eac8" />
      {pieces(76, paper, 10, 4, 83)}
      {[
        greens,
        reds,
        browns,
        gold,
        greens,
        ['#e24a18', '#f58b32', '#ffac48'],
        ['#3e4634', '#253e2d', '#58663b'],
      ].map((colors, i) => (
        <g key={i} transform={`rotate(${(i * 360) / 7}) translate(0 -56) rotate(${i % 2 === 0 ? 13 : -12})`}>
          {pieces(24, colors, i === 2 ? 16 : 37, i === 2 ? 12 : 7, 22, 5, i * 20)}
        </g>
      ))}
      <g transform="scale(.85)">
        <Egg />
      </g>
      {pieces(38, ['#fce6b4', '#fff3c7', '#ac7036'], 5, 2, 81, 2, 8)}
    </>
  )
}
function rolls(art: string) {
  if (art === 'toast')
    return (
      <>
        {[-1, 1].map((v) => (
          <g key={v} transform={`rotate(${v * 12}) translate(${v * 28} ${-v * 14})`}>
            <rect x="-47" y="-49" width="98" height="105" rx="13" fill="#924420" />
            <rect x="-49" y="-52" width="98" height="104" rx="13" fill="#e59342" />
            <rect x="-44" y="-46" width="88" height="93" rx="11" fill="#faca7d" />
            {pieces(29, gold, 20, 14, 40, 6)}
            {pieces(14, greens, 15, 4, 35)}
            <path
              d="M-34 -26L-3 -34L-25 1L16 -18L-6 25L34 3L16 34"
              fill="none"
              stroke="#d74c22"
              strokeWidth="5"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        ))}
      </>
    )
  return (
    <>
      {' '}
      {[-1, 1, 0].map((v, i) => (
        <g key={i} transform={`translate(${v * 38} ${i === 2 ? -34 : 28}) rotate(${v * 18})`}>
          <circle r="38" fill="#a67839" opacity=".18" cy="5" />
          <circle r="38" fill={art === 'riceball' ? '#fff9e6' : '#ce722c'} />
          <circle r="35" fill={art === 'riceball' ? '#fff9e6' : '#f5be5c'} />
          {pieces(40, art === 'riceball' ? paper : gold, 11, 6, 30)}
          {pieces(
            art === 'chive' ? 24 : 13,
            art === 'riceball' ? ['#163731', '#364a37'] : art === 'chive' ? greens : browns,
            art === 'chive' ? 32 : 9,
            4,
            28,
            2,
          )}
          {pieces(10, art === 'chive' ? reds : art === 'riceball' ? gold : greens, 6, 2, 27)}
        </g>
      ))}
    </>
  )
}
function Noodles({ art }: { art: string }) {
  const shade =
    art === 'noodle'
      ? ['#f68b44', '#b93614']
      : art === 'pasta'
        ? ['#ffe29d', '#bd7933']
        : ['#c29259', '#7e4a2f']
  return (
    <>
      <circle r="84" fill={shade[1]} />
      {sequence(22).map((i) => (
        <path
          key={i}
          d="M0 58C-58 66 -76 15 -54 -24S29 -75 52 -37Q78 -8 51 30Q5 80 -43 34Q-85 8 -39 -39Q11 -79 40 -31Q65 14 24 23Q-8 42 -32 14C-63 -28 -3 -58 29 -25 Q57 -6 3 10"
          transform={`rotate(${i * 37}) scale(${0.76 + hash(i) * 0.54})`}
          fill="none"
          stroke={tile(shade, i)}
          strokeWidth={i % 2 ? 2 : 4}
        />
      ))}
      {art === 'pasta'
        ? pieces(12, browns, 24, 15, 45, 7)
        : pieces(22, art === 'noodle' ? greens : ['#163731', '#344835'], 35, 5, 32)}
      <Scallions />
      {pieces(32, paper, 5, 2, 73)}
    </>
  )
}
function Soup({ art }: { art: string }) {
  const colors: Record<string, string> = {
    stew: '#af5b29',
    redstew: '#c63711',
    seaweed: '#64794c',
    eggsoup: '#eabd53',
    potatosoup: '#e6bf7e',
    sprout: '#f4d690',
  }
  return (
    <>
      <circle r="88" fill={colors[art]} />
      {pieces(28, ['#fff6c24d', '#8e4a2638'], 11, 7, 77)}
      {art === 'seaweed' ? (
        pieces(49, ['#244438', '#35664b', '#163b34', '#3b7151'], 40, 17)
      ) : art === 'sprout' ? (
        sequence(23).map((i) => (
          <g key={i} transform={`rotate(${i * 57}) translate(-22 ${-60 + hash(i) * 112})`}>
            <path d="M0 0Q30 -18 53 4" stroke="#fffbe6" strokeWidth="4" fill="none" />
            <ellipse rx="7" ry="4" fill="#fcaf1f" />
          </g>
        ))
      ) : art === 'eggsoup' ? (
        pieces(52, ['#fff9c6', '#ffe988', '#ffd45f'], 31, 14)
      ) : (
        <>
          {pieces(16, art === 'redstew' ? reds : greens, 25, 13, 71)}
          {sequence(7).map((i) => (
            <g key={i} transform={`rotate(${i * 51}) translate(0 -48) rotate(${i * 28})`}>
              <rect x="-15" y="-13" width="32" height="33" rx="4" fill="#c98a4c" />
              <rect
                x="-15"
                y="-15"
                width="32"
                height="29"
                rx="4"
                fill={art === 'potatosoup' ? '#ffe086' : '#ffeebd'}
              />
              <path d="M-10 -8h9" stroke="#fff9df" strokeWidth="3" />
            </g>
          ))}
        </>
      )}
      <Scallions count={13} />
      {pieces(13, art === 'seaweed' ? paper : reds, 5, 3, 74)}
      <path
        d="M-70 -32A75 75 0 0 1 -34 -70M76 4Q74 26 58 42"
        fill="none"
        stroke="#fff8cc"
        strokeWidth="3"
        opacity=".55"
        strokeLinecap="round"
      />
    </>
  )
}
function Food({ art }: { art: string }) {
  if (art === 'bibim') return <Bibim />
  if (['noodle', 'soba', 'pasta'].includes(art)) return <Noodles art={art} />
  if (['toast', 'chive', 'pancake', 'riceball'].includes(art)) return rolls(art)
  if (['seaweed', 'stew', 'redstew', 'eggsoup', 'potatosoup', 'sprout'].includes(art))
    return <Soup art={art} />
  if (['egg', 'kimchi', 'mushroom'].includes(art))
    return (
      <>
        <circle r="85" fill={art === 'kimchi' ? '#c94d17' : '#faf2cd'} />
        {pieces(136, art === 'kimchi' ? reds : paper, 14, 7, 78)}
        {art === 'mushroom'
          ? pieces(23, browns, 41, 16, 58, 9)
          : art === 'egg'
            ? pieces(20, ['#273b2b', '#223729'], 23, 6, 71)
            : pieces(31, browns, 14, 9, 74)}
        <Scallions count={12} />
        {art !== 'mushroom' && <Egg />}
        {pieces(23, ['#fad582', '#ca8c32'], 5, 2, 74)}
      </>
    )
  if (art === 'tofu' || art === 'tteok')
    return (
      <g transform="rotate(-24)">
        <circle r="77" fill={art === 'tofu' ? '#ae511c' : '#fff1da'} />
        {[-1, 0, 1].map((row) => (
          <g key={row} transform={`translate(0 ${row * 45})`}>
            {art === 'tteok' && <path d="M-80 0h154" stroke="#a67333" strokeWidth="4" />}
            {sequence(art === 'tofu' ? 3 : 5).map((i) => (
              <g key={i} transform={`translate(${art === 'tofu' ? i * 44 - 44 : i * 25 - 50} 0)`}>
                <rect
                  x={art === 'tofu' ? -21 : -12}
                  y="-20"
                  width={art === 'tofu' ? 42 : 24}
                  height="44"
                  rx="5"
                  fill="#a43c18"
                />
                <rect
                  x={art === 'tofu' ? -21 : -12}
                  y="-21"
                  width={art === 'tofu' ? 42 : 24}
                  height="38"
                  rx="6"
                  fill={art === 'tofu' ? '#eea251' : '#e85023'}
                />
                <path d="M-6 -14v15" stroke="#ffcc6a" strokeWidth="3" strokeLinecap="round" />
              </g>
            ))}
          </g>
        ))}
        {pieces(24, paper, 5, 2, 69)}
        <Scallions />
      </g>
    )
  if (art === 'zucchini' || art === 'cucumber')
    return (
      <>
        {sequence(20).map((i) => (
          <g key={i} transform={`rotate(${i * 137}) translate(0 ${18 + hash(i) * 46}) rotate(${i * 78})`}>
            <circle r="20" fill={tile(greens, i)} />
            <circle r="16" fill={art === 'cucumber' ? '#cce99a' : '#e8de69'} />
            <path d="M-6 -5L1 8L7 -5" fill="none" stroke="#fff1c0" strokeWidth="4" />
          </g>
        ))}
        {pieces(16, art === 'cucumber' ? reds : paper, 9, 3, 71)}
      </>
    )
  if (art === 'corn')
    return (
      <>
        <circle r="79" fill="#ed9e29" />
        {pieces(110, gold, 17, 14, 71, 6)}
        {sequence(6).map((i) => (
          <path
            key={i}
            d={'M-57 ' + (i * 17 - 43) + 'q35 -10 64 2t47 0'}
            stroke="#fff3c9"
            strokeWidth="7"
            fill="none"
            strokeLinecap="round"
          />
        ))}
        {pieces(12, greens, 6, 2, 69)}
      </>
    )
  return (
    <>
      {pieces(52, art === 'tomato' ? gold : greens, 32, 22, 68, 9)}
      {pieces(17, art === 'tomato' ? reds : paper, 28, 17, 64, art === 'tomato' ? 12 : 4)}
      <Scallions />
      {pieces(20, paper, 5, 2, 68)}
    </>
  )
}

export const DishArt = memo(function DishArt({ art }: { art: string }) {
  const clip = useId()
  const dark = ['stew', 'redstew', 'corn', 'soba', 'kimchi', 'tofu', 'eggsoup', 'seaweed'].includes(art)
  return (
    <svg viewBox="-114 -114 228 228" aria-hidden="true" className="dish-art">
      <defs>
        <clipPath id={clip}>
          <circle r="87" />
        </clipPath>
      </defs>
      <circle r="103" cx="3" cy="8" fill="#573110" opacity=".12" />
      <circle r="103" cy="4" fill={dark ? '#13251f' : '#c2b7a4'} />
      <circle r="103" fill={dark ? '#395149' : '#fffdf3'} />
      <circle r="96" stroke={dark ? '#759082' : '#decbb1'} strokeWidth="1.7" fill="none" />
      <circle r="88" fill={dark ? '#263832' : '#f2ebdc'} />
      <g clipPath={`url(#${clip})`}>
        <Food art={art} />
      </g>
    </svg>
  )
})

export function Feast() {
  return (
    <div className="feast" aria-hidden="true">
      <svg viewBox="0 0 430 329" className="feast-table">
        <g transform="translate(227 172) rotate(21)">
          <rect x="-133" y="-255" width="237" height="550" fill="#dbdebd" />
          {sequence(13).map((i) => (
            <path key={i} d={`M${-116 + 17 * i} -250v500`} stroke="#fff9d7" strokeWidth="5" opacity=".5" />
          ))}
          {sequence(31).map((i) => (
            <path key={i} d={`M-133 ${-250 + 17 * i}h237`} stroke="#fff9d7" strokeWidth="5" opacity=".6" />
          ))}
        </g>
        <g transform="translate(355 153) rotate(14)" strokeLinecap="round">
          <path d="M0 -130v270M17 -129L7 139" stroke="#8e5231" strokeWidth="6" />
          <path d="M0 -132v70M17 -131l-3 70" stroke="#cb4229" strokeWidth="7" />
          <path d="M0 -81v4M15 -81v4" stroke="#ffecc5" strokeWidth="7" />
        </g>
        <g transform="translate(47 82) rotate(-22)">
          <circle cy="3" r="41" fill="#c3b89a" />
          <circle r="41" fill="#fff9e8" />
          <circle r="34" fill="#284736" />
          <circle r="30" fill="#521d14" />
          {pieces(13, greens, 9, 6, 18)}
          {pieces(10, paper, 4, 2, 22)}
        </g>
        <g transform="translate(77 278) rotate(42)">
          {[-33, 17, 61].map((i) => (
            <g key={i} transform={`rotate(${i})`}>
              <path d="M0 0Q-33 -22 -2 -57Q21 -26 0 0" fill={i === 17 ? '#678945' : '#295c42'} />
              <path d="M0 -2L-3 -45" stroke="#cfd283" strokeWidth="2" />
            </g>
          ))}
        </g>
      </svg>
      <DishArt art="bibim" />
    </div>
  )
}
