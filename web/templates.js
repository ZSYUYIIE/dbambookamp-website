export const bintanCropSource = 'https://bintankab.bps.go.id/id/statistics-table/3/WXpSVU5uUTBOSEl5WVhGQmVESTVSVnBSVlhWeVVUMDkjMw%3D%3D/production-of-annual-fruits-and-vegetables-by-kind-of-plant-in-bintan-regency--2020.html';

export const cropTemplates = [
  {
    id: 'pineapple', name: 'Pineapple', localName: 'Nanas',
    weights: [55, 15, 30],
    measures: ['Marketable fruit weight', 'Plant base stability', 'Leaf integrity'],
    rubrics: [
      'Assess marketable fruit weight per plant at harvest. 0 = no marketable fruit · 5 = meets the trial target · 10 = exceeds the target with sound fruit.',
      'Assess the stem and plant base. 0 = collapsed or severely damaged · 5 = upright with minor damage · 10 = firm, upright and undamaged.',
      'Assess the rosette. 0 = severe yellowing or loss · 5 = meets the trial target for healthy leaf area · 10 = full rosette with minimal damage.',
    ],
  },
  {
    id: 'durian', name: 'Durian', localName: 'Durian',
    weights: [50, 25, 25],
    measures: ['Marketable fruit yield', 'Trunk growth and condition', 'Canopy condition'],
    rubrics: [
      'Assess marketable fruit yield per bearing tree over the agreed harvest window. 0 = none · 5 = meets the trial yield target · 10 = exceeds target with sound fruit.',
      'Measure trunk diameter change at a marked height and inspect the bark. 0 = severe deterioration · 5 = expected growth with little damage · 10 = exceeds growth target with intact bark.',
      'Assess retained healthy foliage. 0 = extensive leaf loss or dieback · 5 = typical healthy coverage for the stage · 10 = uniform healthy canopy with minimal damage.',
    ],
  },
  {
    id: 'banana', name: 'Banana', localName: 'Pisang',
    weights: [50, 20, 30],
    measures: ['Marketable bunch weight', 'Pseudostem strength', 'Functional leaf count'],
    rubrics: [
      'Weigh marketable fruit from the bunch. 0 = no marketable fruit · 5 = meets the trial target · 10 = exceeds the target with sound fruit.',
      'Assess the pseudostem. 0 = collapsed or severely damaged · 5 = upright with expected growth · 10 = strong, upright and undamaged.',
      'Count largely green, functional leaves at the selected stage. 0 = almost none · 5 = meets the trial target · 10 = exceeds the target with minimal damage.',
    ],
  },
  {
    id: 'jackfruit', name: 'Jackfruit', localName: 'Nangka',
    weights: [50, 25, 25],
    measures: ['Marketable fruit yield', 'Trunk growth and condition', 'Leaf retention'],
    rubrics: [
      'Assess marketable yield per tree using a target for the selected crop. 0 = no marketable fruit · 5 = meets the trial target · 10 = exceeds it with sound fruit.',
      'Measure trunk diameter change at a marked height. 0 = severe damage or dieback · 5 = expected growth · 10 = exceeds the growth target with intact bark.',
      'Assess foliage retention and visible damage. 0 = extensive leaf loss · 5 = expected healthy foliage for the stage · 10 = full canopy with minimal leaf damage.',
    ],
  },
  {
    id: 'papaya', name: 'Papaya', localName: 'Pepaya',
    weights: [50, 20, 30],
    measures: ['Marketable fruit yield', 'Stem condition', 'Healthy leaf crown'],
    rubrics: [
      'Measure marketable fruit per plant over the agreed harvest window. 0 = none · 5 = meets the trial yield target · 10 = exceeds target with sound fruit.',
      'Inspect the main stem. 0 = broken, collapsed or severely damaged · 5 = upright with expected growth · 10 = strong, straight and undamaged.',
      'Assess the crown at the selected stage. 0 = severe leaf loss or distortion · 5 = expected healthy leaf area · 10 = well-retained healthy leaves with minimal damage.',
    ],
  },
  {
    id: 'mango', name: 'Mango', localName: 'Mangga',
    weights: [50, 25, 25],
    measures: ['Marketable fruit yield', 'Trunk growth and condition', 'Canopy condition'],
    rubrics: [
      'Measure marketable fruit yield per bearing tree over the agreed harvest window. 0 = none · 5 = meets the trial target · 10 = exceeds the target with sound fruit.',
      'Measure trunk diameter change at a marked height and inspect the bark. 0 = severe deterioration · 5 = expected growth with little damage · 10 = exceeds the growth target with intact bark.',
      'Assess leaf retention and visible damage at the same growth stage. 0 = severe loss or dieback · 5 = expected healthy coverage · 10 = full, healthy canopy with minimal damage.',
    ],
  },
];
