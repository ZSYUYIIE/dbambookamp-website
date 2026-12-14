export const bintanCropSource = 'https://bintankab.bps.go.id/id/statistics-table/3/WXpSVU5uUTBOSEl5WVhGQmVESTVSVnBSVlhWeVVUMDkjMw%3D%3D/production-of-annual-fruits-and-vegetables-by-kind-of-plant-in-bintan-regency--2020.html';

export const cropTemplates = [
  {
    id: 'pineapple', name: 'Pineapple', localName: 'Nanas',
    weights: [55, 15, 30],
    measures: ['Marketable fruit weight', 'Plant base stability', 'Leaf integrity'],
    rubrics: [
      { method: 'Assess marketable fruit weight per plant at harvest.', 0: 'no marketable fruit', 50: 'meets the trial target', 100: 'exceeds the target with sound fruit.' },
      { method: 'Assess the stem and plant base.', 0: 'collapsed or severely damaged', 50: 'upright with minor damage', 100: 'firm, upright and undamaged.' },
      { method: 'Assess the rosette.', 0: 'severe yellowing or loss', 50: 'meets the trial target for healthy leaf area', 100: 'full rosette with minimal damage.' },
    ],
  },
  {
    id: 'durian', name: 'Durian', localName: 'Durian',
    weights: [50, 25, 25],
    measures: ['Marketable fruit yield', 'Trunk growth and condition', 'Canopy condition'],
    rubrics: [
      { method: 'Assess marketable fruit yield per bearing tree over the agreed harvest window.', 0: 'none', 50: 'meets the trial yield target', 100: 'exceeds target with sound fruit.' },
      { method: 'Measure trunk diameter change at a marked height and inspect the bark.', 0: 'severe deterioration', 50: 'expected growth with little damage', 100: 'exceeds growth target with intact bark.' },
      { method: 'Assess retained healthy foliage.', 0: 'extensive leaf loss or dieback', 50: 'typical healthy coverage for the stage', 100: 'uniform healthy canopy with minimal damage.' },
    ],
  },
  {
    id: 'banana', name: 'Banana', localName: 'Pisang',
    weights: [50, 20, 30],
    measures: ['Marketable bunch weight', 'Pseudostem strength', 'Functional leaf count'],
    rubrics: [
      { method: 'Weigh marketable fruit from the bunch.', 0: 'no marketable fruit', 50: 'meets the trial target', 100: 'exceeds the target with sound fruit.' },
      { method: 'Assess the pseudostem.', 0: 'collapsed or severely damaged', 50: 'upright with expected growth', 100: 'strong, upright and undamaged.' },
      { method: 'Count largely green, functional leaves at the selected stage.', 0: 'almost none', 50: 'meets the trial target', 100: 'exceeds the target with minimal damage.' },
    ],
  },
  {
    id: 'jackfruit', name: 'Jackfruit', localName: 'Nangka',
    weights: [50, 25, 25],
    measures: ['Marketable fruit yield', 'Trunk growth and condition', 'Leaf retention'],
    rubrics: [
      { method: 'Assess marketable yield per tree using a target for the selected crop.', 0: 'no marketable fruit', 50: 'meets the trial target', 100: 'exceeds it with sound fruit.' },
      { method: 'Measure trunk diameter change at a marked height.', 0: 'severe damage or dieback', 50: 'expected growth', 100: 'exceeds the growth target with intact bark.' },
      { method: 'Assess foliage retention and visible damage.', 0: 'extensive leaf loss', 50: 'expected healthy foliage for the stage', 100: 'full canopy with minimal leaf damage.' },
    ],
  },
  {
    id: 'papaya', name: 'Papaya', localName: 'Pepaya',
    weights: [50, 20, 30],
    measures: ['Marketable fruit yield', 'Stem condition', 'Healthy leaf crown'],
    rubrics: [
      { method: 'Measure marketable fruit per plant over the agreed harvest window.', 0: 'none', 50: 'meets the trial yield target', 100: 'exceeds target with sound fruit.' },
      { method: 'Inspect the main stem.', 0: 'broken, collapsed or severely damaged', 50: 'upright with expected growth', 100: 'strong, straight and undamaged.' },
      { method: 'Assess the crown at the selected stage.', 0: 'severe leaf loss or distortion', 50: 'expected healthy leaf area', 100: 'well-retained healthy leaves with minimal damage.' },
    ],
  },
  {
    id: 'mango', name: 'Mango', localName: 'Mangga',
    weights: [50, 25, 25],
    measures: ['Marketable fruit yield', 'Trunk growth and condition', 'Canopy condition'],
    rubrics: [
      { method: 'Measure marketable fruit yield per bearing tree over the agreed harvest window.', 0: 'none', 50: 'meets the trial target', 100: 'exceeds the target with sound fruit.' },
      { method: 'Measure trunk diameter change at a marked height and inspect the bark.', 0: 'severe deterioration', 50: 'expected growth with little damage', 100: 'exceeds the growth target with intact bark.' },
      { method: 'Assess leaf retention and visible damage at the same growth stage.', 0: 'severe loss or dieback', 50: 'expected healthy coverage', 100: 'full, healthy canopy with minimal damage.' },
    ],
  },
];
