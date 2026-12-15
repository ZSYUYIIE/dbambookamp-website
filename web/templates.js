export const bintanCropSource =
  "https://bintankab.bps.go.id/id/statistics-table/3/WXpSVU5uUTBOSEl5WVhGQmVESTVSVnBSVlhWeVVUMDkjMw%3D%3D/production-of-annual-fruits-and-vegetables-by-kind-of-plant-in-bintan-regency--2020.html";

export const cropTemplates = [
  {
    id: "pineapple",
    name: "Pineapple",
    localName: "Nanas",
    weights: [55, 15, 30],
    measures: ["Marketable fruit weight", "Plant base stability", "Leaf integrity"],
    rubrics: [
      {
        method: "Assess marketable fruit weight per plant at harvest.",
        0: "no marketable fruit",
        50: "meets the trial target",
        100: "exceeds the target with sound fruit.",
      },
      {
        method: "Assess the stem and plant base.",
        0: "collapsed or severely damaged",
        50: "upright with minor damage",
        100: "firm, upright and undamaged.",
      },
      {
        method: "Assess the rosette.",
        0: "severe yellowing or loss",
        50: "meets the trial target for healthy leaf area",
        100: "full rosette with minimal damage.",
      },
    ],
    indonesian: {
      measures: ["Berat buah layak jual", "Kekokohan pangkal tanaman", "Keutuhan daun"],
      rubrics: [
        {
          method: "Nilai berat buah layak jual per tanaman saat panen.",
          0: "tidak ada buah layak jual",
          50: "memenuhi target percobaan",
          100: "melebihi target dengan buah yang sehat.",
        },
        {
          method: "Nilai batang dan pangkal tanaman.",
          0: "roboh atau rusak parah",
          50: "tegak dengan sedikit kerusakan",
          100: "kokoh, tegak dan tidak rusak.",
        },
        {
          method: "Nilai roset daun.",
          0: "daun menguning parah atau hilang",
          50: "memenuhi target percobaan untuk luas daun sehat",
          100: "roset penuh dengan kerusakan minimal.",
        },
      ],
    },
  },
  {
    id: "durian",
    name: "Durian",
    localName: "Durian",
    weights: [50, 25, 25],
    measures: ["Marketable fruit yield", "Trunk growth and condition", "Canopy condition"],
    rubrics: [
      {
        method: "Assess marketable fruit yield per bearing tree over the agreed harvest window.",
        0: "none",
        50: "meets the trial yield target",
        100: "exceeds target with sound fruit.",
      },
      {
        method: "Measure trunk diameter change at a marked height and inspect the bark.",
        0: "severe deterioration",
        50: "expected growth with little damage",
        100: "exceeds growth target with intact bark.",
      },
      {
        method: "Assess retained healthy foliage.",
        0: "extensive leaf loss or dieback",
        50: "typical healthy coverage for the stage",
        100: "uniform healthy canopy with minimal damage.",
      },
    ],
    indonesian: {
      measures: ["Hasil buah layak jual", "Pertumbuhan dan kondisi batang", "Kondisi tajuk"],
      rubrics: [
        {
          method:
            "Nilai hasil buah layak jual per pohon berbuah selama masa panen yang disepakati.",
          0: "tidak ada",
          50: "memenuhi target hasil percobaan",
          100: "melebihi target dengan buah yang sehat.",
        },
        {
          method:
            "Ukur pertambahan diameter batang pada tinggi yang ditandai dan periksa kulit batang.",
          0: "kerusakan parah",
          50: "tumbuh sesuai harapan dengan sedikit kerusakan",
          100: "melebihi target pertumbuhan dengan kulit batang utuh.",
        },
        {
          method: "Nilai daun sehat yang bertahan.",
          0: "banyak daun gugur atau mati pucuk",
          50: "tutupan daun sehat yang wajar untuk tahap ini",
          100: "tajuk sehat merata dengan kerusakan minimal.",
        },
      ],
    },
  },
  {
    id: "banana",
    name: "Banana",
    localName: "Pisang",
    weights: [50, 20, 30],
    measures: ["Marketable bunch weight", "Pseudostem strength", "Functional leaf count"],
    rubrics: [
      {
        method: "Weigh marketable fruit from the bunch.",
        0: "no marketable fruit",
        50: "meets the trial target",
        100: "exceeds the target with sound fruit.",
      },
      {
        method: "Assess the pseudostem.",
        0: "collapsed or severely damaged",
        50: "upright with expected growth",
        100: "strong, upright and undamaged.",
      },
      {
        method: "Count largely green, functional leaves at the selected stage.",
        0: "almost none",
        50: "meets the trial target",
        100: "exceeds the target with minimal damage.",
      },
    ],
    indonesian: {
      measures: ["Berat tandan layak jual", "Kekuatan batang semu", "Jumlah daun fungsional"],
      rubrics: [
        {
          method: "Timbang buah layak jual dari tandan.",
          0: "tidak ada buah layak jual",
          50: "memenuhi target percobaan",
          100: "melebihi target dengan buah yang sehat.",
        },
        {
          method: "Nilai batang semu.",
          0: "roboh atau rusak parah",
          50: "tegak dengan pertumbuhan sesuai harapan",
          100: "kuat, tegak dan tidak rusak.",
        },
        {
          method: "Hitung daun yang sebagian besar hijau dan berfungsi pada tahap yang dipilih.",
          0: "hampir tidak ada",
          50: "memenuhi target percobaan",
          100: "melebihi target dengan kerusakan minimal.",
        },
      ],
    },
  },
  {
    id: "jackfruit",
    name: "Jackfruit",
    localName: "Nangka",
    weights: [50, 25, 25],
    measures: ["Marketable fruit yield", "Trunk growth and condition", "Leaf retention"],
    rubrics: [
      {
        method: "Assess marketable yield per tree using a target for the selected crop.",
        0: "no marketable fruit",
        50: "meets the trial target",
        100: "exceeds it with sound fruit.",
      },
      {
        method: "Measure trunk diameter change at a marked height.",
        0: "severe damage or dieback",
        50: "expected growth",
        100: "exceeds the growth target with intact bark.",
      },
      {
        method: "Assess foliage retention and visible damage.",
        0: "extensive leaf loss",
        50: "expected healthy foliage for the stage",
        100: "full canopy with minimal leaf damage.",
      },
    ],
    indonesian: {
      measures: ["Hasil buah layak jual", "Pertumbuhan dan kondisi batang", "Daun yang bertahan"],
      rubrics: [
        {
          method: "Nilai hasil layak jual per pohon dengan target untuk tanaman ini.",
          0: "tidak ada buah layak jual",
          50: "memenuhi target percobaan",
          100: "melebihi target dengan buah yang sehat.",
        },
        {
          method: "Ukur pertambahan diameter batang pada tinggi yang ditandai.",
          0: "kerusakan parah atau mati pucuk",
          50: "tumbuh sesuai harapan",
          100: "melebihi target pertumbuhan dengan kulit batang utuh.",
        },
        {
          method: "Nilai daun yang bertahan dan kerusakan yang terlihat.",
          0: "banyak daun gugur",
          50: "daun sehat sesuai harapan untuk tahap ini",
          100: "tajuk penuh dengan kerusakan daun minimal.",
        },
      ],
    },
  },
  {
    id: "papaya",
    name: "Papaya",
    localName: "Pepaya",
    weights: [50, 20, 30],
    measures: ["Marketable fruit yield", "Stem condition", "Healthy leaf crown"],
    rubrics: [
      {
        method: "Measure marketable fruit per plant over the agreed harvest window.",
        0: "none",
        50: "meets the trial yield target",
        100: "exceeds target with sound fruit.",
      },
      {
        method: "Inspect the main stem.",
        0: "broken, collapsed or severely damaged",
        50: "upright with expected growth",
        100: "strong, straight and undamaged.",
      },
      {
        method: "Assess the crown at the selected stage.",
        0: "severe leaf loss or distortion",
        50: "expected healthy leaf area",
        100: "well-retained healthy leaves with minimal damage.",
      },
    ],
    indonesian: {
      measures: ["Hasil buah layak jual", "Kondisi batang", "Mahkota daun sehat"],
      rubrics: [
        {
          method: "Ukur buah layak jual per tanaman selama masa panen yang disepakati.",
          0: "tidak ada",
          50: "memenuhi target hasil percobaan",
          100: "melebihi target dengan buah yang sehat.",
        },
        {
          method: "Periksa batang utama.",
          0: "patah, roboh atau rusak parah",
          50: "tegak dengan pertumbuhan sesuai harapan",
          100: "kuat, lurus dan tidak rusak.",
        },
        {
          method: "Nilai mahkota daun pada tahap yang dipilih.",
          0: "banyak daun hilang atau berubah bentuk",
          50: "luas daun sehat sesuai harapan",
          100: "daun sehat bertahan baik dengan kerusakan minimal.",
        },
      ],
    },
  },
  {
    id: "mango",
    name: "Mango",
    localName: "Mangga",
    weights: [50, 25, 25],
    measures: ["Marketable fruit yield", "Trunk growth and condition", "Canopy condition"],
    rubrics: [
      {
        method: "Measure marketable fruit yield per bearing tree over the agreed harvest window.",
        0: "none",
        50: "meets the trial target",
        100: "exceeds the target with sound fruit.",
      },
      {
        method: "Measure trunk diameter change at a marked height and inspect the bark.",
        0: "severe deterioration",
        50: "expected growth with little damage",
        100: "exceeds the growth target with intact bark.",
      },
      {
        method: "Assess leaf retention and visible damage at the same growth stage.",
        0: "severe loss or dieback",
        50: "expected healthy coverage",
        100: "full, healthy canopy with minimal damage.",
      },
    ],
    indonesian: {
      measures: ["Hasil buah layak jual", "Pertumbuhan dan kondisi batang", "Kondisi tajuk"],
      rubrics: [
        {
          method: "Ukur hasil buah layak jual per pohon berbuah selama masa panen yang disepakati.",
          0: "tidak ada",
          50: "memenuhi target percobaan",
          100: "melebihi target dengan buah yang sehat.",
        },
        {
          method:
            "Ukur pertambahan diameter batang pada tinggi yang ditandai dan periksa kulit batang.",
          0: "kerusakan parah",
          50: "tumbuh sesuai harapan dengan sedikit kerusakan",
          100: "melebihi target pertumbuhan dengan kulit batang utuh.",
        },
        {
          method:
            "Nilai daun yang bertahan dan kerusakan yang terlihat pada tahap pertumbuhan yang sama.",
          0: "banyak daun hilang atau mati pucuk",
          50: "tutupan daun sehat sesuai harapan",
          100: "tajuk penuh dan sehat dengan kerusakan minimal.",
        },
      ],
    },
  },
];
