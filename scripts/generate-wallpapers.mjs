import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'

const W = 1920
const H = 1080
const outDir = join(process.cwd(), 'public/wallpapers/official')

const titles = {
  'dawn-ridge': 'Misty Ridge',
  'alpine-lake': 'Alpine Lake',
  'coast-dusk': 'Coastal Dusk',
  'forest-mist': 'Pine Mist',
  'desert-dune': 'Dune Lines',
  'snow-field': 'Snowfield Glow',
  'autumn-lane': 'Autumn Path',
  'star-hill': 'Starry Hill',
  'aurora-veil': 'Aurora Veil',
  'dusk-mesh': 'Dusk Mesh',
  'tide-line': 'Tide Line',
  'ember': 'Ember',
  'paper-moon': 'Paper Moon',
  'glass-garden': 'Glass Garden',
  'ink-flow': 'Ink Flow',
  'lime-haze': 'Lime Haze',
}

const grain = `
  <filter id="grain" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency="0.86" numOctaves="3" stitchTiles="stitch"/>
    <feColorMatrix type="saturate" values="0"/>
  </filter>`
const finish =
  '<rect width="1920" height="1080" filter="url(#grain)" opacity="0.055" style="mix-blend-mode:soft-light"/>'

function svg(title, defs, body) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice">
<title>${title}</title>
<defs>${defs}${grain}</defs>
${body}
${finish}
</svg>
`
}

function stars(count, width, height, seed = 7) {
  let value = seed
  const random = () => {
    value = (value * 16807) % 2147483647
    return (value - 1) / 2147483646
  }
  return Array.from({ length: count }, () => {
    const x = (random() * width).toFixed(1)
    const y = (random() * height).toFixed(1)
    const r = (0.5 + random() * 1.7).toFixed(2)
    const o = (0.25 + random() * 0.7).toFixed(2)
    return `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff" opacity="${o}"/>`
  }).join('')
}

function pineLine(baseY, height, step, color, opacity) {
  const points = [`0,${H}`, `0,${baseY}`]
  for (let x = 0; x <= W + step; x += step) {
    const peak = baseY - height * (0.62 + ((x / step) % 3) * 0.16)
    points.push(`${x + step * 0.22},${baseY - height * 0.34}`)
    points.push(`${x + step * 0.5},${peak}`)
    points.push(`${x + step * 0.78},${baseY - height * 0.34}`)
    points.push(`${x + step},${baseY}`)
  }
  points.push(`${W},${H}`)
  return `<polygon points="${points.join(' ')}" fill="${color}" opacity="${opacity}"/>`
}

const files = {}

files['dawn-ridge'] = svg(
  titles['dawn-ridge'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1080" gradientUnits="userSpaceOnUse">
    <stop stop-color="#F8D3B2"/><stop offset=".38" stop-color="#EFA985"/><stop offset=".7" stop-color="#8A7289"/><stop offset="1" stop-color="#334357"/>
  </linearGradient>
  <radialGradient id="sun" cx="0" cy="0" r="1" gradientTransform="translate(1190 470) rotate(90) scale(330)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFF4D8"/><stop offset=".45" stop-color="#FFD9A3" stop-opacity=".82"/><stop offset="1" stop-color="#FFC58E" stop-opacity="0"/>
  </radialGradient>
  <filter id="mist"><feGaussianBlur stdDeviation="28"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1190" cy="470" r="330" fill="url(#sun)"/>
  <circle cx="1190" cy="470" r="74" fill="#FFF1D4" opacity=".95"/>
  <path d="M0 555C130 500 255 520 380 470 520 414 650 520 800 472 950 424 1070 500 1220 452 1370 404 1500 500 1640 462 1760 428 1850 452 1920 432V1080H0Z" fill="#596579" opacity=".55"/>
  <path d="M0 668C155 610 300 678 452 622 610 564 740 658 892 610 1044 562 1180 650 1340 602 1500 554 1620 650 1780 612 1862 592 1902 600 1920 596V1080H0Z" fill="#33465A" opacity=".82"/>
  <ellipse cx="720" cy="665" rx="820" ry="72" fill="#EBD7CB" opacity=".3" filter="url(#mist)"/>
  <path d="M0 782C188 712 362 792 542 732 722 672 882 782 1062 736 1242 690 1402 790 1582 742 1722 704 1832 744 1920 718V1080H0Z" fill="#1D2D38"/>
  <ellipse cx="1230" cy="760" rx="950" ry="92" fill="#D9CCC6" opacity=".2" filter="url(#mist)"/>
  <path d="M0 912C220 852 422 922 642 872 862 822 1042 902 1262 862 1482 822 1682 892 1920 846V1080H0Z" fill="#101D25"/>`,
)

files['alpine-lake'] = svg(
  titles['alpine-lake'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1080" gradientUnits="userSpaceOnUse">
    <stop stop-color="#D9EEF1"/><stop offset=".45" stop-color="#9FC6D3"/><stop offset=".62" stop-color="#6B95A6"/><stop offset="1" stop-color="#244A5C"/>
  </linearGradient>
  <linearGradient id="lake" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#6E9EAB"/><stop offset=".4" stop-color="#37677A"/><stop offset="1" stop-color="#12303D"/>
  </linearGradient>
  <linearGradient id="snow" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#F5FBFC"/><stop offset="1" stop-color="#B8D7DF"/>
  </linearGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="14"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1480" cy="225" r="62" fill="#F4FAF7" opacity=".8"/>
  <path d="M0 600 230 430 390 535 590 300 790 505 990 360 1210 540 1430 335 1640 500 1810 405 1920 480V690H0Z" fill="#496D7E"/>
  <path d="M540 345 590 300 655 370 615 365 590 385 570 355 550 380Z" fill="url(#snow)"/>
  <path d="M1380 380 1430 335 1500 408 1455 393 1430 420 1408 390 1384 420Z" fill="url(#snow)"/>
  <path d="M0 665 260 585 510 660 750 570 1010 670 1260 580 1510 665 1750 590 1920 650V760H0Z" fill="#2D5160"/>
  <path d="M0 708H1920V1080H0Z" fill="url(#lake)"/>
  <path d="M590 710 790 930 990 710Z" fill="#315A69" opacity=".35" filter="url(#blur)"/>
  <path d="M1380 710 1480 850 1580 710Z" fill="#315A69" opacity=".25" filter="url(#blur)"/>
  <g stroke="#D7EBEE" stroke-linecap="round" opacity=".24">
    <path d="M210 800h420M720 850h360M1210 810h500M300 930h600M1080 960h460" stroke-width="2"/>
    <path d="M470 875h250M1480 900h300" stroke-width="1.2"/>
  </g>
  <path d="M0 1025 230 960 450 1010 690 945 920 1020 1180 955 1450 1020 1700 950 1920 1000V1080H0Z" fill="#0A1D25"/>`,
)

files['coast-dusk'] = svg(
  titles['coast-dusk'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#F8B46D"/><stop offset=".34" stop-color="#EE7D63"/><stop offset=".64" stop-color="#9A5B76"/><stop offset="1" stop-color="#322C49"/>
  </linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#D58B71"/><stop offset=".45" stop-color="#6D5968"/><stop offset="1" stop-color="#1E2B3D"/>
  </linearGradient>
  <radialGradient id="glow" cx="0" cy="0" r="1" gradientTransform="translate(1310 520) rotate(90) scale(350 640)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFE1AE" stop-opacity=".88"/><stop offset="1" stop-color="#FFB07A" stop-opacity="0"/>
  </radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="22"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1310" cy="520" r="350" fill="url(#glow)"/>
  <circle cx="1310" cy="520" r="86" fill="#FFEAC2" opacity=".96"/>
  <g fill="#F7C5A3" opacity=".18" filter="url(#soft)">
    <ellipse cx="480" cy="270" rx="330" ry="54"/><ellipse cx="1100" cy="345" rx="410" ry="42"/><ellipse cx="1660" cy="235" rx="290" ry="60"/>
  </g>
  <path d="M0 620H1920V1080H0Z" fill="url(#sea)"/>
  <g stroke="#FFDDA9" stroke-linecap="round" opacity=".5">
    <path d="M1180 655h260M1130 690h350M1210 730h230M1160 775h310M1230 825h190M1190 880h260M1250 940h170" stroke-width="5"/>
    <path d="M1100 665h120M1490 710h150M1110 810h120M1430 875h130" stroke-width="2" opacity=".7"/>
  </g>
  <path d="M0 620 90 590 160 560 245 585 310 625 390 650 430 700 380 760 300 785 260 860 170 910 80 890 0 930Z" fill="#1A2230"/>
  <path d="M1920 650 1830 610 1770 565 1700 590 1635 620 1580 680 1600 745 1680 790 1740 870 1830 900 1920 950Z" fill="#121A27"/>
  <g fill="#0E1725">
    <path d="M0 940 360 900 720 940 1080 905 1440 945 1800 905 1920 930V1080H0Z" opacity=".75"/>
  </g>`,
)

files['forest-mist'] = svg(
  titles['forest-mist'],
  `<linearGradient id="air" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#DDE7DC"/><stop offset=".4" stop-color="#A9C0B2"/><stop offset=".75" stop-color="#68897D"/><stop offset="1" stop-color="#2D4B43"/>
  </linearGradient>
  <filter id="fog"><feGaussianBlur stdDeviation="34"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#air)"/>
  <circle cx="1420" cy="260" r="270" fill="#F8F4D9" opacity=".24" filter="url(#fog)"/>
  ${pineLine(790, 250, 68, '#78978A', 0.34)}
  <ellipse cx="960" cy="760" rx="1100" ry="95" fill="#E6EDE4" opacity=".42" filter="url(#fog)"/>
  ${pineLine(880, 310, 58, '#52786C', 0.5)}
  <ellipse cx="720" cy="880" rx="1020" ry="82" fill="#DDE7DC" opacity=".38" filter="url(#fog)"/>
  ${pineLine(960, 340, 52, '#335B50', 0.68)}
  <ellipse cx="1180" cy="985" rx="1000" ry="66" fill="#D7E2D8" opacity=".26" filter="url(#fog)"/>
  ${pineLine(1040, 380, 46, '#173F37', 0.82)}
  <g stroke="#D7E7DC" stroke-linecap="round" opacity=".16">
    <path d="M230 350 980 870M620 240 1380 760M1250 290 1760 620" stroke-width="2"/>
  </g>
  <path d="M0 1000 240 935 480 995 720 925 980 1000 1220 940 1480 1005 1710 930 1920 985V1080H0Z" fill="#0C2A23"/>`,
)

files['desert-dune'] = svg(
  titles['desert-dune'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#F8D9A8"/><stop offset=".55" stop-color="#E7A873"/><stop offset="1" stop-color="#A7614C"/>
  </linearGradient>
  <linearGradient id="d1" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#D99A5F"/><stop offset="1" stop-color="#A96843"/></linearGradient>
  <linearGradient id="d2" x1="0" y1="0" x2="0" y2="1"><stop stop-color="#C27E4E"/><stop offset="1" stop-color="#7E4632"/></linearGradient>
  <radialGradient id="sun" cx="0" cy="0" r="1" gradientTransform="translate(1450 300) rotate(90) scale(260)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFF5D6"/><stop offset="1" stop-color="#FFE2AE" stop-opacity="0"/>
  </radialGradient>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1450" cy="300" r="260" fill="url(#sun)"/>
  <circle cx="1450" cy="300" r="66" fill="#FFF4D0" opacity=".9"/>
  <path d="M0 640C260 590 420 700 690 655 960 610 1170 530 1440 610 1650 672 1810 625 1920 570V1080H0Z" fill="url(#d1)"/>
  <path d="M0 790C250 700 460 845 730 782 1010 716 1280 760 1510 840 1700 904 1830 860 1920 826V1080H0Z" fill="#B8774C"/>
  <path d="M0 905C290 815 530 940 820 900 1110 860 1340 930 1600 980 1730 1005 1840 990 1920 970V1080H0Z" fill="url(#d2)"/>
  <path d="M0 900C330 820 560 925 850 890 1130 856 1370 915 1620 975 1750 1005 1850 990 1920 974" fill="none" stroke="#F3C58E" stroke-width="4" opacity=".3"/>
  <path d="M0 720C320 654 560 760 840 716 1130 670 1330 690 1600 760 1750 798 1860 786 1920 764" fill="none" stroke="#F7D3A2" stroke-width="3" opacity=".26"/>
  <g fill="#6E3D2C" opacity=".2">
    <ellipse cx="1460" cy="845" rx="330" ry="44"/><ellipse cx="500" cy="775" rx="260" ry="30"/>
  </g>`,
)

files['snow-field'] = svg(
  titles['snow-field'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#DDEFF5"/><stop offset=".5" stop-color="#B9D5E2"/><stop offset="1" stop-color="#789EB2"/>
  </linearGradient>
  <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#FAFDFD"/><stop offset=".55" stop-color="#DFECF1"/><stop offset="1" stop-color="#A9C4D2"/>
  </linearGradient>
  <radialGradient id="glow" cx="0" cy="0" r="1" gradientTransform="translate(560 235) rotate(90) scale(250)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFF7E4" stop-opacity=".9"/><stop offset="1" stop-color="#FFF7E4" stop-opacity="0"/>
  </radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="20"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="560" cy="235" r="250" fill="url(#glow)"/>
  <circle cx="560" cy="235" r="54" fill="#FFFDF0" opacity=".9"/>
  <path d="M0 625 270 500 480 590 720 455 960 600 1200 490 1430 610 1650 510 1920 620V1080H0Z" fill="#9DB9C8" opacity=".75"/>
  <path d="M0 690C280 620 440 730 720 668 980 610 1200 690 1450 760 1660 820 1820 760 1920 720V1080H0Z" fill="url(#snow)"/>
  <path d="M0 840C300 760 570 870 860 820 1130 774 1380 840 1630 910 1740 940 1840 930 1920 905V1080H0Z" fill="#F1F8FA" opacity=".9"/>
  <path d="M0 985C310 910 590 1000 900 955 1180 914 1450 975 1920 1020V1080H0Z" fill="#D6E7EE"/>
  <g fill="#54717F">
    <path d="M1320 805 1350 720 1380 805Z"/><path d="M1360 815 1400 705 1440 815Z"/><path d="M1405 820 1435 745 1465 820Z"/>
    <path d="M1285 825 1310 765 1335 825Z"/>
  </g>
  <g>
    <rect x="1510" y="792" width="88" height="60" rx="4" fill="#714A3C"/>
    <path d="M1498 796 1554 752 1610 796Z" fill="#3E2A25"/>
    <rect x="1545" y="812" width="18" height="22" fill="#F4C97A" opacity=".9"/>
    <rect x="1572" y="836" width="16" height="16" fill="#F4C97A" opacity=".65"/>
  </g>
  <ellipse cx="1554" cy="870" rx="150" ry="20" fill="#8BA9B8" opacity=".28" filter="url(#soft)"/>
  <g stroke="#FFFFFF" opacity=".28" stroke-linecap="round">
    <path d="M180 900c160-22 260 10 390-8M1080 925c150-20 250 8 380-10M540 990c180-20 300 8 430-10" stroke-width="2"/>
  </g>`,
)

files['autumn-lane'] = svg(
  titles['autumn-lane'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#F4D3A5"/><stop offset=".55" stop-color="#DAA473"/><stop offset="1" stop-color="#8E5E45"/>
  </linearGradient>
  <linearGradient id="road" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#8A6B4F"/><stop offset="1" stop-color="#3A2B23"/>
  </linearGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="18"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1390" cy="300" r="240" fill="#FFE5B0" opacity=".2" filter="url(#soft)"/>
  <path d="M0 560C250 480 520 540 760 500 1030 455 1300 515 1560 470 1720 442 1840 460 1920 490V1080H0Z" fill="#9B6B43"/>
  <g fill="#C98A3D" opacity=".9">
    <circle cx="170" cy="420" r="190"/><circle cx="430" cy="500" r="250"/><circle cx="70" cy="650" r="230"/>
    <circle cx="1590" cy="410" r="210"/><circle cx="1810" cy="540" r="260"/><circle cx="1400" cy="520" r="160"/>
  </g>
  <g fill="#8E552C" opacity=".8">
    <circle cx="260" cy="300" r="130"/><circle cx="620" cy="420" r="160"/><circle cx="1280" cy="360" r="130"/><circle cx="1690" cy="300" r="160"/>
  </g>
  <g fill="#E1A14A" opacity=".55">
    <circle cx="330" cy="610" r="120"/><circle cx="960" cy="430" r="90"/><circle cx="1520" cy="620" r="130"/>
  </g>
  <path d="M850 1080 900 820C930 690 950 620 960 560 970 620 990 690 1020 820L1070 1080Z" fill="url(#road)"/>
  <path d="M930 1080 952 850C960 750 958 650 960 590 962 650 960 750 968 850L990 1080Z" fill="#D9B383" opacity=".25"/>
  <g fill="#5E3A24">
    <rect x="260" y="700" width="44" height="300" rx="16"/>
    <rect x="1600" y="690" width="48" height="320" rx="16"/>
    <path d="M230 900 282 900 300 1080 212 1080Z"/>
    <path d="M1570 900 1622 900 1640 1080 1552 1080Z"/>
  </g>
  <g fill="#D18A3C" opacity=".65">
    <ellipse cx="470" cy="880" rx="120" ry="28"/><ellipse cx="1450" cy="940" rx="140" ry="30"/><ellipse cx="1040" cy="1000" rx="110" ry="24"/>
  </g>
  <path d="M0 1080V960C230 930 430 970 650 990 760 1000 830 1000 900 995L960 1080Z" fill="#38261E" opacity=".7"/>
  <path d="M1920 1080V950C1690 925 1490 965 1270 990 1160 1002 1080 1002 1020 995L960 1080Z" fill="#38261E" opacity=".7"/>`,
)

files['star-hill'] = svg(
  titles['star-hill'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#050A16"/><stop offset=".55" stop-color="#0A1B31"/><stop offset="1" stop-color="#1B3344"/>
  </linearGradient>
  <linearGradient id="milky" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#A8C9FF" stop-opacity="0"/><stop offset=".5" stop-color="#C9D9FF" stop-opacity=".4"/><stop offset="1" stop-color="#9EB7FF" stop-opacity="0"/>
  </linearGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="42"/></filter>
  <filter id="glow"><feGaussianBlur stdDeviation="10"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  ${stars(260, W, 800, 11)}
  <ellipse cx="980" cy="390" rx="760" ry="120" fill="url(#milky)" filter="url(#blur)" transform="rotate(-26 980 390)"/>
  <g fill="#EAF2FF">
    <circle cx="420" cy="180" r="3"/><circle cx="1280" cy="260" r="2.5"/><circle cx="1580" cy="140" r="2"/><circle cx="760" cy="320" r="2"/>
  </g>
  <path d="M0 760 240 690 470 745 700 665 940 750 1170 690 1420 760 1640 700 1920 770V1080H0Z" fill="#0A1821"/>
  <path d="M0 860C270 790 500 900 780 850 1040 805 1250 860 1490 910 1680 950 1820 920 1920 890V1080H0Z" fill="#061119"/>
  <g transform="translate(1260 690)">
    <path d="M0 30 24 0 48 30Z" fill="#152A2C"/>
    <path d="M20 30h8v14h-8z" fill="#0B1718"/>
    <circle cx="42" cy="42" r="5" fill="#FFC46A" opacity=".8" filter="url(#glow)"/>
  </g>
  <g fill="#FFD08A" filter="url(#glow)">
    <circle cx="1302" cy="732" r="2.2"/><circle cx="1314" cy="724" r="1.6"/><circle cx="1294" cy="745" r="1.4"/>
  </g>`,
)

files['aurora-veil'] = svg(
  titles['aurora-veil'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#031019"/><stop offset=".6" stop-color="#06202A"/><stop offset="1" stop-color="#0A2A2C"/>
  </linearGradient>
  <linearGradient id="a1" x1="0" y1="0" x2="1" y2="0">
    <stop stop-color="#65F7C8" stop-opacity="0"/><stop offset=".28" stop-color="#65F7C8" stop-opacity=".55"/><stop offset=".62" stop-color="#8DEBFF" stop-opacity=".3"/><stop offset="1" stop-color="#67C7FF" stop-opacity="0"/>
  </linearGradient>
  <linearGradient id="a2" x1="0" y1="0" x2="1" y2="0">
    <stop stop-color="#A78BFA" stop-opacity="0"/><stop offset=".45" stop-color="#9D8CFF" stop-opacity=".35"/><stop offset="1" stop-color="#6EE7B7" stop-opacity="0"/>
  </linearGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="26"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  ${stars(180, W, 620, 21)}
  <path d="M-60 460C220 240 480 520 760 310 1010 120 1270 390 1540 250 1730 154 1870 230 1980 300L1980 570C1740 430 1600 610 1350 520 1050 412 900 650 620 520 350 395 160 630-60 560Z" fill="url(#a1)" filter="url(#blur)"/>
  <path d="M-40 610C260 420 430 700 720 520 980 358 1190 590 1460 430 1660 312 1840 370 1960 440L1960 660C1720 570 1580 740 1320 650 1040 550 900 770 600 670 330 578 150 740-40 690Z" fill="url(#a2)" filter="url(#blur)" opacity=".85"/>
  <path d="M0 780 250 710 470 780 700 690 930 780 1180 720 1420 800 1660 730 1920 790V1080H0Z" fill="#06171C"/>
  <path d="M0 900C280 840 520 930 790 880 1050 830 1280 900 1530 950 1710 986 1840 960 1920 930V1080H0Z" fill="#030D10"/>
  <ellipse cx="960" cy="1040" rx="780" ry="80" fill="#2E8B7A" opacity=".16" filter="url(#blur)"/>`,
)

files['dusk-mesh'] = svg(
  titles['dusk-mesh'],
  `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#10141D"/><stop offset=".55" stop-color="#1A1C2B"/><stop offset="1" stop-color="#251C2B"/>
  </linearGradient>
  <radialGradient id="o1" cx="0" cy="0" r="1" gradientTransform="translate(440 280) rotate(45) scale(620)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FF7A59" stop-opacity=".62"/><stop offset="1" stop-color="#FF7A59" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="o2" cx="0" cy="0" r="1" gradientTransform="translate(1480 760) rotate(45) scale(720)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#6C8BFF" stop-opacity=".48"/><stop offset="1" stop-color="#6C8BFF" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="o3" cx="0" cy="0" r="1" gradientTransform="translate(1220 180) rotate(45) scale(520)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#B26BFF" stop-opacity=".42"/><stop offset="1" stop-color="#B26BFF" stop-opacity="0"/>
  </radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="40"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="440" cy="280" r="620" fill="url(#o1)" filter="url(#blur)"/>
  <circle cx="1480" cy="760" r="720" fill="url(#o2)" filter="url(#blur)"/>
  <circle cx="1220" cy="180" r="520" fill="url(#o3)" filter="url(#blur)"/>
  <g stroke="#FFFFFF" opacity=".075">
    ${Array.from({ length: 19 }, (_, i) => `<path d="M${i * 120} 0v1080"/>`).join('')}
    ${Array.from({ length: 10 }, (_, i) => `<path d="M0 ${i * 120}h1920"/>`).join('')}
  </g>
  <g fill="#FFFFFF" opacity=".22">
    ${Array.from({ length: 14 }, (_, i) => `<circle cx="${120 + i * 130}" cy="${300 + ((i * 137) % 480)}" r="${i % 3 === 0 ? 3 : 1.6}"/>`).join('')}
  </g>
  <path d="M0 880C350 820 610 940 920 900 1240 858 1490 820 1920 900V1080H0Z" fill="#10111A" opacity=".7"/>`,
)

files['tide-line'] = svg(
  titles['tide-line'],
  `<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#EAF1EF"/><stop offset=".55" stop-color="#C3D8D7"/><stop offset="1" stop-color="#7FA6A8"/>
  </linearGradient>
  <linearGradient id="sea" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#8FB3B4"/><stop offset=".45" stop-color="#5F8A8E"/><stop offset="1" stop-color="#274E56"/>
  </linearGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="24"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#sky)"/>
  <circle cx="1320" cy="350" r="200" fill="#FFF8E6" opacity=".35" filter="url(#soft)"/>
  <circle cx="1320" cy="350" r="76" fill="#FFF7E0" opacity=".82"/>
  <path d="M0 600H1920V1080H0Z" fill="url(#sea)"/>
  <path d="M0 600H1920" stroke="#F5F7EB" stroke-width="2" opacity=".35"/>
  <g fill="none" stroke-linecap="round">
    <path d="M0 665C260 625 460 700 700 665 960 626 1180 695 1420 660 1610 632 1780 660 1920 648" stroke="#EAF4F1" stroke-width="10" opacity=".18"/>
    <path d="M0 735C290 690 500 770 780 728 1010 694 1240 760 1480 730 1670 706 1810 730 1920 718" stroke="#D9EBEA" stroke-width="6" opacity=".2"/>
    <path d="M0 815C300 780 560 845 820 815 1080 785 1300 840 1520 820 1710 803 1830 815 1920 805" stroke="#C5DFDF" stroke-width="4" opacity=".18"/>
    <path d="M0 895C330 860 590 920 880 895 1140 872 1360 918 1590 900 1740 888 1850 895 1920 888" stroke="#B7D6D7" stroke-width="3" opacity=".16"/>
    <path d="M0 975C380 940 640 1000 940 972 1220 946 1450 995 1700 980 1800 974 1870 978 1920 974" stroke="#A9CDCF" stroke-width="2" opacity=".14"/>
  </g>
  <g fill="#FFF6DD" opacity=".4">
    <rect x="1240" y="640" width="180" height="4" rx="2"/><rect x="1290" y="700" width="100" height="3" rx="1.5"/><rect x="1210" y="760" width="240" height="3" rx="1.5"/>
  </g>
  <path d="M0 980C250 940 480 1000 760 975 1040 950 1290 1000 1560 985 1720 977 1840 982 1920 978V1080H0Z" fill="#17383F" opacity=".48"/>`,
)

files['ember'] = svg(
  titles.ember,
  `<linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
    <stop stop-color="#0B0A09"/><stop offset=".6" stop-color="#1A0F0A"/><stop offset="1" stop-color="#2A130B"/>
  </linearGradient>
  <radialGradient id="fire" cx="0" cy="0" r="1" gradientTransform="translate(960 670) rotate(90) scale(520 760)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFCA7A" stop-opacity=".82"/><stop offset=".3" stop-color="#FF7A2F" stop-opacity=".42"/><stop offset="1" stop-color="#C2410C" stop-opacity="0"/>
  </radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="16"/></filter>
  <filter id="smoke"><feGaussianBlur stdDeviation="34"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#bg)"/>
  <ellipse cx="960" cy="700" rx="760" ry="520" fill="url(#fire)"/>
  <g fill="none" stroke="#7C3B22" stroke-width="22" opacity=".18" filter="url(#smoke)">
    <path d="M560 1080C620 850 440 760 600 530 700 390 860 430 840 280"/>
    <path d="M1300 1080C1240 880 1420 780 1280 590 1200 480 1040 520 1060 360"/>
  </g>
  <g filter="url(#blur)">
    <circle cx="880" cy="740" r="160" fill="#FF6A1A" opacity=".38"/>
    <circle cx="1040" cy="790" r="120" fill="#FFB25E" opacity=".4"/>
    <circle cx="980" cy="690" r="70" fill="#FFE0A3" opacity=".62"/>
  </g>
  <g fill="#FFD08A">
    ${Array.from({ length: 38 }, (_, i) => {
      const x = 420 + ((i * 271) % 1080)
      const y = 420 + ((i * 173) % 560)
      const r = 1 + (i % 4)
      return `<circle cx="${x}" cy="${y}" r="${r}" opacity="${0.25 + (i % 5) * 0.1}"/>`
    }).join('')}
  </g>
  <g fill="#FF8A3D" opacity=".5">
    <circle cx="700" cy="560" r="3"/><circle cx="1180" cy="490" r="2.4"/><circle cx="1370" cy="690" r="2"/><circle cx="520" cy="760" r="2.2"/>
  </g>
  <path d="M0 1010 210 955 430 1000 660 960 880 1010 1120 966 1370 1018 1610 965 1920 1005V1080H0Z" fill="#060403"/>`,
)

files['paper-moon'] = svg(
  titles['paper-moon'],
  `<linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#F7F2E7"/><stop offset=".5" stop-color="#EFE8DA"/><stop offset="1" stop-color="#E2DACB"/>
  </linearGradient>
  <radialGradient id="moon" cx="0" cy="0" r="1" gradientTransform="translate(1290 400) rotate(90) scale(300)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFFDF4"/><stop offset=".74" stop-color="#F2E7CE"/><stop offset="1" stop-color="#E3D5B8"/>
  </radialGradient>
  <filter id="soft"><feGaussianBlur stdDeviation="26"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#paper)"/>
  <circle cx="1290" cy="400" r="300" fill="#F6EEDC" opacity=".45" filter="url(#soft)"/>
  <circle cx="1290" cy="400" r="212" fill="url(#moon)"/>
  <g fill="#D9CBAF" opacity=".35">
    <circle cx="1220" cy="345" r="34"/><circle cx="1340" cy="300" r="18"/><circle cx="1370" cy="455" r="42"/><circle cx="1200" cy="480" r="22"/>
  </g>
  <path d="M0 760C240 735 500 780 760 758 1030 735 1290 765 1540 748 1720 736 1840 745 1920 740V1080H0Z" fill="#DCD3C2" opacity=".65"/>
  <path d="M0 850C300 820 520 875 800 848 1070 822 1320 860 1590 842 1740 832 1850 840 1920 835V1080H0Z" fill="#CFC5B2" opacity=".55"/>
  <g stroke="#8E8472" stroke-linecap="round" opacity=".4">
    <path d="M150 500h360M150 516h220M1420 740h300M1420 756h180" stroke-width="2"/>
  </g>
  <g fill="#8E8472" opacity=".45">
    <circle cx="300" cy="640" r="2"/><circle cx="380" cy="690" r="1.4"/><circle cx="1580" cy="640" r="1.6"/>
  </g>
  <path d="M520 900c80-24 150 2 220-14M1210 930c90-20 170 6 250-12" fill="none" stroke="#B8AC98" stroke-width="2" opacity=".4" stroke-linecap="round"/>`,
)

files['glass-garden'] = svg(
  titles['glass-garden'],
  `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#071715"/><stop offset=".55" stop-color="#0C2522"/><stop offset="1" stop-color="#09201F"/>
  </linearGradient>
  <linearGradient id="g1" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#C8FFF1" stop-opacity=".48"/><stop offset=".55" stop-color="#62D7BF" stop-opacity=".16"/><stop offset="1" stop-color="#2A8C7F" stop-opacity=".04"/>
  </linearGradient>
  <linearGradient id="g2" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#DFF8FF" stop-opacity=".4"/><stop offset=".6" stop-color="#74BEFF" stop-opacity=".12"/><stop offset="1" stop-color="#3D63C9" stop-opacity=".03"/>
  </linearGradient>
  <radialGradient id="light" cx="0" cy="0" r="1" gradientTransform="translate(1350 200) rotate(90) scale(620)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#B8FFF0" stop-opacity=".22"/><stop offset="1" stop-color="#B8FFF0" stop-opacity="0"/>
  </radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="18"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="1350" cy="200" r="620" fill="url(#light)"/>
  <g opacity=".95">
    <path d="M380 760C260 600 320 330 560 220 660 390 640 650 500 800 440 850 400 820 380 760Z" fill="url(#g1)" stroke="#BFFFF2" stroke-opacity=".2"/>
    <path d="M980 880C880 700 960 410 1220 300 1300 500 1260 760 1100 900 1040 942 1000 920 980 880Z" fill="url(#g2)" stroke="#D6F5FF" stroke-opacity=".16"/>
    <path d="M1380 820C1300 690 1360 470 1560 380 1660 530 1620 720 1490 842 1446 884 1400 862 1380 820Z" fill="url(#g1)" stroke="#BFFFF2" stroke-opacity=".16"/>
    <path d="M700 700C640 590 700 420 870 350 940 470 920 640 810 720 760 752 720 740 700 700Z" fill="url(#g2)" stroke="#D6F5FF" stroke-opacity=".14"/>
  </g>
  <g fill="none" stroke="#BEFBEA" stroke-linecap="round" opacity=".2">
    <path d="M470 740C420 560 480 380 590 280" stroke-width="2"/>
    <path d="M1060 820C1010 620 1060 450 1180 360" stroke-width="2"/>
    <path d="M1450 780C1410 640 1450 500 1530 430" stroke-width="1.6"/>
  </g>
  <g fill="#CFFFF2" opacity=".45">
    ${Array.from({ length: 22 }, (_, i) => `<circle cx="${240 + ((i * 317) % 1500)}" cy="${160 + ((i * 191) % 760)}" r="${1 + (i % 3) * 0.8}"/>`).join('')}
  </g>
  <ellipse cx="960" cy="1050" rx="760" ry="90" fill="#2DD4BF" opacity=".08" filter="url(#blur)"/>`,
)

files['ink-flow'] = svg(
  titles['ink-flow'],
  `<linearGradient id="paper" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#F8F5ED"/><stop offset=".55" stop-color="#F0ECE2"/><stop offset="1" stop-color="#E5E0D4"/>
  </linearGradient>
  <linearGradient id="ink" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#1D2426"/><stop offset=".6" stop-color="#0D1213"/><stop offset="1" stop-color="#2A3434"/>
  </linearGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="12"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#paper)"/>
  <path d="M120 720C240 560 300 340 470 300 600 270 660 390 600 520 540 650 380 760 240 800 160 824 96 790 120 720Z" fill="url(#ink)" opacity=".1" filter="url(#blur)"/>
  <path d="M340 760C470 640 520 420 680 360 790 318 850 420 800 530 730 690 560 830 410 860 340 874 302 814 340 760Z" fill="url(#ink)"/>
  <path d="M1040 300C1160 380 1200 560 1360 600 1500 636 1620 540 1660 400 1690 296 1780 300 1780 430 1780 660 1600 820 1380 800 1160 780 1020 620 966 440 936 338 990 260 1040 300Z" fill="url(#ink)" opacity=".88"/>
  <path d="M700 980C850 900 980 930 1150 900 1300 874 1420 806 1540 822 1640 836 1680 910 1600 950 1460 1020 1210 1010 1030 1020 880 1028 780 1010 700 1040 660 1054 650 1000 700 980Z" fill="#17201F" opacity=".6"/>
  <g fill="none" stroke="#0D1213" stroke-linecap="round">
    <path d="M860 190c120 18 170 96 150 190" stroke-width="8" opacity=".7"/>
    <path d="M1750 760c-70 40-130 44-190 20" stroke-width="5" opacity=".55"/>
    <path d="M210 950c80-20 130-10 190 20" stroke-width="3" opacity=".4"/>
  </g>
  <rect x="1510" y="880" width="86" height="86" rx="8" fill="#A33A31" opacity=".82"/>
  <path d="M1534 906h38M1534 922h38M1534 938h26" stroke="#F8F2E6" stroke-width="3" opacity=".8"/>
  <g fill="#0D1213" opacity=".6">
    <circle cx="330" cy="210" r="3"/><circle cx="390" cy="238" r="1.6"/><circle cx="1660" cy="650" r="2.2"/><circle cx="1710" cy="690" r="1.2"/>
  </g>`,
)

files['lime-haze'] = svg(
  titles['lime-haze'],
  `<linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
    <stop stop-color="#D9EE9A"/><stop offset=".45" stop-color="#A9D45C"/><stop offset="1" stop-color="#5E9E35"/>
  </linearGradient>
  <radialGradient id="glow" cx="0" cy="0" r="1" gradientTransform="translate(1200 360) rotate(90) scale(520)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#FFFFD7" stop-opacity=".7"/><stop offset="1" stop-color="#FFFFD7" stop-opacity="0"/>
  </radialGradient>
  <radialGradient id="bokeh" cx="0" cy="0" r="1" gradientTransform="translate(0 0) rotate(90) scale(1)" gradientUnits="userSpaceOnUse">
    <stop stop-color="#F8FFE3" stop-opacity=".8"/><stop offset="1" stop-color="#F8FFE3" stop-opacity="0"/>
  </radialGradient>
  <filter id="blur"><feGaussianBlur stdDeviation="24"/></filter>`,
  `<rect width="1920" height="1080" fill="url(#bg)"/>
  <circle cx="1200" cy="360" r="520" fill="url(#glow)" filter="url(#blur)"/>
  <g opacity=".55">
    <circle cx="380" cy="300" r="190" fill="#F4FFD9" filter="url(#blur)"/>
    <circle cx="1600" cy="760" r="260" fill="#2E6B2C" opacity=".35" filter="url(#blur)"/>
    <circle cx="860" cy="900" r="230" fill="#E7FFAF" opacity=".5" filter="url(#blur)"/>
  </g>
  <g fill="#F9FFE8" opacity=".45">
    <circle cx="620" cy="260" r="34"/><circle cx="700" cy="340" r="18"/><circle cx="1510" cy="300" r="46"/><circle cx="1370" cy="200" r="22"/>
    <circle cx="340" cy="700" r="28"/><circle cx="1660" cy="580" r="16"/><circle cx="1100" cy="820" r="38"/><circle cx="930" cy="700" r="14"/>
  </g>
  <g fill="none" stroke="#F5FFDE" stroke-linecap="round" opacity=".3">
    <path d="M120 940C360 820 520 860 720 760 940 650 1140 690 1360 590 1540 510 1720 540 1840 480" stroke-width="3"/>
    <path d="M220 1010C480 900 660 940 880 850 1090 764 1290 800 1500 720" stroke-width="2"/>
  </g>
  <path d="M0 1000C320 940 580 1000 860 970 1140 940 1410 990 1680 970 1780 962 1860 966 1920 962V1080H0Z" fill="#407A2D" opacity=".32"/>
  <g fill="#2F6426" opacity=".22">
    <ellipse cx="330" cy="990" rx="260" ry="60"/><ellipse cx="1540" cy="1000" rx="300" ry="54"/>
  </g>`,
)

await mkdir(outDir, { recursive: true })
for (const [name, content] of Object.entries(files)) {
  await writeFile(join(outDir, `${name}.svg`), content, 'utf8')
}
console.log(`Wrote ${Object.keys(files).length} wallpapers to ${outDir}`)
