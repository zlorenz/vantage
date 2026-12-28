/**
 * Unit checks for display-title compile / resolve.
 *   npx tsx shared/display-titles/display-titles.test.ts
 */

import assert from 'node:assert/strict'

import {
  compileDisplayTitles,
  documentTitleLines,
  resolveDisplayTitleParts,
  resolveDisplayTitles,
} from './index'

function testCompileMammotion() {
  const result = compileDisplayTitles({
    brandName: 'Mammotion',
    productName: 'LUBA Mini AWD',
    campaignTitle: 'Compact, Powerful & Ready to Conquer Your Lawn',
  })
  assert.equal(
    result.longTitle,
    'Mammotion LUBA Mini AWD Compact, Powerful & Ready to Conquer Your Lawn',
  )
  // Header uses the campaign (matches longTitle + live site). Changed from product-first 2026-07.
  assert.equal(
    result.headerTitle,
    'Mammotion Compact, Powerful & Ready to Conquer Your Lawn',
  )
  assert.equal(result.thumbTitle, 'Mammotion LUBA Mini AWD')
  assert.equal(
    result.documentTitle,
    'Mammotion LUBA Mini AWD – Compact, Powerful & Ready to Conquer Your Lawn',
  )
}

function testCompileBrandOnly() {
  const result = compileDisplayTitles({brandName: 'Aquafina'})
  assert.equal(result.thumbTitle, 'Aquafina')
  assert.equal(result.headerTitle, 'Aquafina')
  assert.equal(result.longTitle, 'Aquafina')
  assert.equal(result.documentTitle, 'Aquafina')
}

function testCompileBrandProductNoCampaign() {
  const result = compileDisplayTitles({
    brandName: 'Ulike',
    productName: 'Air 10',
  })
  assert.equal(result.thumbTitle, 'Ulike Air 10')
  assert.equal(
    result.headerTitle,
    'Ulike Air 10',
  )
  assert.equal(
    result.longTitle,
    'Ulike Air 10',
  )
  assert.equal(result.documentTitle, 'Ulike Air 10')
}

function testCompileThumbDedupesRepeatedBrandInProduct() {
  const ulike = compileDisplayTitles({
    brandName: 'Ulike',
    productName: 'Ulike Air 10',
  })
  assert.equal(ulike.thumbTitle, 'Ulike Air 10')

  const vinamilk = compileDisplayTitles({
    brandName: 'Vinamilk',
    productName: 'Vinamilk Probi',
  })
  assert.equal(vinamilk.thumbTitle, 'Vinamilk Probi')

  const tpbank = compileDisplayTitles({
    brandName: 'TPBank',
    productName: 'TPBank App',
  })
  assert.equal(tpbank.thumbTitle, 'TPBank App')
}

function testCompileThumbDedupesChineseAndCampaignBrandPrefix() {
  const vinamilkZh = compileDisplayTitles({
    brandName: '维那奶',
    productName: '维那奶益生菌',
  })
  assert.equal(vinamilkZh.thumbTitle, '维那奶益生菌')

  const tpbankZh = compileDisplayTitles({
    brandName: 'TP银行',
    productName: 'TP 银行应用',
  })
  assert.equal(tpbankZh.thumbTitle, 'TP 银行应用')

  const goveeZh = compileDisplayTitles({
    brandName: 'Govee',
    campaignTitle: 'Govee 点亮空间想象',
  })
  assert.equal(goveeZh.thumbTitle, 'Govee 点亮空间想象')
}

function testCompileThumbKeepsBrandWhenPrefixIsLongerWord() {
  const oppo = compileDisplayTitles({
    brandName: 'Oppo',
    productName: 'Opportunity',
  })
  assert.equal(oppo.thumbTitle, 'Oppo Opportunity')
}

function testCompileBrandCampaignNoProduct() {
  const result = compileDisplayTitles({
    brandName: 'Aquafina',
    campaignTitle: 'Vietnam',
  })
  assert.equal(result.thumbTitle, 'Aquafina Vietnam')
  assert.equal(
    result.headerTitle,
    'Aquafina Vietnam',
  )
  assert.equal(
    result.longTitle,
    'Aquafina Vietnam',
  )
  assert.equal(result.documentTitle, 'Aquafina – Vietnam')
}

function testCompileThumbOmitsLongCampaign() {
  const violoop = compileDisplayTitles({
    brandName: 'VioLoop',
    campaignTitle: 'AI Agent for your PC',
  })
  assert.equal(violoop.thumbTitle, 'VioLoop')
  assert.equal(
    violoop.headerTitle,
    'VioLoop AI Agent for your PC',
  )

  const govee = compileDisplayTitles({
    brandName: 'Govee',
    campaignTitle: 'For Every Mood of Home',
  })
  assert.equal(govee.thumbTitle, 'Govee')

  const shortCampaign = compileDisplayTitles({
    brandName: 'Govee',
    campaignTitle: 'Unstoppable Fun',
  })
  assert.equal(shortCampaign.thumbTitle, 'Govee Unstoppable Fun')
}

function testCompileThumbOmitsLongProductPrefersShortCampaign() {
  const longProduct = compileDisplayTitles({
    brandName: 'Bambu Lab',
    productName: 'Vortek Hotend Change System',
  })
  assert.equal(longProduct.thumbTitle, 'Bambu Lab')

  const longProductShortCampaign = compileDisplayTitles({
    brandName: 'Bitget',
    productName: 'GetAgent ft. Julián Álvarez',
    campaignTitle: 'Trade Smarter',
  })
  // Product too long → fall back to short campaign
  assert.equal(longProductShortCampaign.thumbTitle, 'Bitget Trade Smarter')
}

function testCompileThumbKeepsShortProductOverCampaign() {
  const result = compileDisplayTitles({
    brandName: 'Mammotion',
    productName: 'LUBA Mini AWD',
    campaignTitle: 'Compact, Powerful & Ready to Conquer Your Lawn',
  })
  assert.equal(result.thumbTitle, 'Mammotion LUBA Mini AWD')
}

function testCompileHeaderMatchesThumbPartsWithoutCapOrBreak() {
  // Long campaign omitted from thumb, but header still uses it (no length cap), solid, no <br>.
  const longCampaign = compileDisplayTitles({
    brandName: 'VioLoop',
    campaignTitle: 'AI Agent for your PC',
  })
  assert.equal(longCampaign.thumbTitle, 'VioLoop')
  assert.equal(
    longCampaign.headerTitle,
    'VioLoop AI Agent for your PC',
  )
  assert.ok(!longCampaign.headerTitle.includes('<br>'))

  // Campaign present → header uses campaign even when a long product exists.
  const longProduct = compileDisplayTitles({
    brandName: 'Bambu Lab',
    productName: 'Vortek Hotend Change System',
    campaignTitle: 'Trade Smarter',
  })
  assert.equal(longProduct.thumbTitle, 'Bambu Lab Trade Smarter')
  // Header uses the campaign (matches longTitle + live site). Changed from product-first 2026-07.
  assert.equal(
    longProduct.headerTitle,
    'Bambu Lab Trade Smarter',
  )
  assert.ok(!longProduct.headerTitle.includes('<br>'))
}

function testCompileDualBrand() {
  const result = compileDisplayTitles({
    brandName: 'Samsung x Discovery',
    campaignTitle: 'Explore Life Refocused with the Galaxy S21',
  })
  // Long campaign omitted from thumb
  assert.equal(result.thumbTitle, 'Samsung x Discovery')
  assert.equal(
    result.documentTitle,
    'Samsung x Discovery – Explore Life Refocused with the Galaxy S21',
  )
}

function testCompileHeroFilmTitle() {
  const bitget = compileDisplayTitles({
    brandName: 'Bitget',
    campaignTitle: 'Elite Traders',
    heroFilmTitle: 'Matthew (AlphanumetriX)',
  })
  assert.equal(
    bitget.headerTitle,
    'Bitget Elite Traders',
  )
  assert.equal(
    bitget.longTitle,
    'Bitget Elite Traders Matthew (AlphanumetriX)',
  )
  assert.equal(bitget.documentTitle, 'Bitget – Elite Traders')
  assert.equal(bitget.thumbTitle, 'Bitget Elite Traders')

  const oppo = compileDisplayTitles({
    brandName: 'OPPO',
    productName: 'Reno10 Pro+ 5G',
    heroFilmTitle: 'Fast Charging',
  })
  assert.equal(
    oppo.headerTitle,
    'OPPO Reno10 Pro+ 5G',
  )
  assert.equal(
    oppo.longTitle,
    'OPPO Reno10 Pro+ 5G Fast Charging',
  )
  assert.equal(oppo.documentTitle, 'OPPO Reno10 Pro+ 5G')
}

function testResolveOverride() {
  const withOverride = resolveDisplayTitles(
    {
      brandName: 'Govee',
      productName: 'Outdoor Lights',
      thumbTitleOverride: 'GOVEE<br>CUSTOM',
    },
    'en',
  )
  assert.equal(withOverride.thumbTitle, 'GOVEE<br>CUSTOM')
  assert.equal(
    withOverride.headerTitle,
    'Govee Outdoor Lights',
  )

  const noParts = resolveDisplayTitles({}, 'en')
  assert.equal(noParts.thumbTitle, '')
  assert.equal(noParts.headerTitle, '')
  assert.equal(noParts.longTitle, '')
}

function testResolveDisplayTitleParts() {
  const en = resolveDisplayTitleParts(
    {
      brandName: 'TPBank',
      productName: 'App',
      campaignTitle: null,
    },
    'en',
  )
  assert.equal(en.brandName, 'TPBank')
  assert.equal(en.productName, 'App')
  assert.equal(en.campaignTitle, null)

  const zh = resolveDisplayTitleParts(
    {
      brandName: 'Govee',
      productName: 'Outdoor Lights',
      campaignTitle: 'Shining with Govee',
      brandNameZh: 'Govee',
      productNameZh: '户外灯',
    },
    'zh',
  )
  assert.equal(zh.brandName, 'Govee')
  assert.equal(zh.productName, '户外灯')
  assert.equal(zh.campaignTitle, 'Shining with Govee')
}

function testDocumentTitleLines() {
  assert.deepEqual(
    documentTitleLines({
      brandName: 'Mondo Robotics',
      productName: 'Beni',
      campaignTitle: 'All-Terrain Camera Robot',
    }),
    {brandLine: 'Mondo Robotics Beni', campaignLine: 'All-Terrain Camera Robot'},
  )
  assert.deepEqual(
    documentTitleLines({
      brandName: '妙动科技',
      productName: 'Beni',
      campaignTitle: '你的首款全地形摄影机器人 Beni',
    }),
    {brandLine: '妙动科技 Beni', campaignLine: '你的首款全地形摄影机器人 Beni'},
  )
  assert.equal(documentTitleLines({brandName: 'Aquafina'}), null)
  assert.deepEqual(
    documentTitleLines({brandName: 'Ulike', productName: 'Air 10'}),
    {brandLine: 'Ulike', campaignLine: 'Air 10'},
  )
}

function testResolveZhFallback() {
  const result = resolveDisplayTitles(
    {
      brandName: 'Govee',
      productName: 'Outdoor Lights',
      brandNameZh: 'Govee',
      productNameZh: '户外灯',
    },
    'zh',
  )
  assert.equal(result.thumbTitle, 'Govee 户外灯')
}

const tests = [
  testCompileMammotion,
  testCompileBrandOnly,
  testCompileBrandProductNoCampaign,
  testCompileThumbDedupesRepeatedBrandInProduct,
  testCompileThumbDedupesChineseAndCampaignBrandPrefix,
  testCompileThumbKeepsBrandWhenPrefixIsLongerWord,
  testCompileBrandCampaignNoProduct,
  testCompileThumbOmitsLongCampaign,
  testCompileThumbOmitsLongProductPrefersShortCampaign,
  testCompileThumbKeepsShortProductOverCampaign,
  testCompileHeaderMatchesThumbPartsWithoutCapOrBreak,
  testCompileDualBrand,
  testCompileHeroFilmTitle,
  testDocumentTitleLines,
  testResolveOverride,
  testResolveZhFallback,
  testResolveDisplayTitleParts,
]

for (const test of tests) {
  test()
  console.log(`ok ${test.name}`)
}

console.log(`\n${tests.length} passed`)
