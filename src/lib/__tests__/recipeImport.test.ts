import { describe, expect, it } from 'vitest';
import {
  decodeHtmlEntities,
  extractRecipeFromHtml,
  isPrivateOrLocalHostname,
  parseIngredientLine,
  parseIsoDurationMinutes,
  parseYieldServings,
  validateImportUrl,
} from '../recipeImport';

describe('recipeImport', () => {
  it('blocks local, private, link-local, and non-http URLs', () => {
    expect(isPrivateOrLocalHostname('localhost')).toBe(true);
    expect(isPrivateOrLocalHostname('127.0.0.1')).toBe(true);
    expect(isPrivateOrLocalHostname('10.0.0.5')).toBe(true);
    expect(isPrivateOrLocalHostname('172.16.0.1')).toBe(true);
    expect(isPrivateOrLocalHostname('192.168.1.10')).toBe(true);
    expect(isPrivateOrLocalHostname('169.254.169.254')).toBe(true);
    expect(isPrivateOrLocalHostname('[::1]')).toBe(true);
    expect(isPrivateOrLocalHostname('::ffff:127.0.0.1')).toBe(true);
    expect(isPrivateOrLocalHostname('metadata.google.internal')).toBe(true);
    expect(isPrivateOrLocalHostname('allrecipes.com')).toBe(false);

    expect(validateImportUrl('').valid).toBe(false);
    expect(validateImportUrl('ftp://example.com/recipe').valid).toBe(false);
    expect(validateImportUrl('javascript:alert(1)').valid).toBe(false);
    expect(validateImportUrl('https://user:pass@example.com/r').valid).toBe(false);
    expect(validateImportUrl('http://localhost:3000/r').valid).toBe(false);
    expect(validateImportUrl('http://192.168.1.5/recipe').valid).toBe(false);
    expect(validateImportUrl('https://example.com/recipes/biryani').valid).toBe(true);
  });

  it('decodes HTML entities including fractions and numeric codes', () => {
    expect(decodeHtmlEntities('Mom&apos;s &amp; Dad&rsquo;s &frac12; cup &#8212; tasty')).toBe(
      "Mom's & Dad's ½ cup — tasty"
    );
  });

  it('parses ISO-8601 and plain text durations', () => {
    expect(parseIsoDurationMinutes('PT15M')).toBe(15);
    expect(parseIsoDurationMinutes('PT1H20M')).toBe(80);
    expect(parseIsoDurationMinutes('PT2H')).toBe(120);
    expect(parseIsoDurationMinutes('1 hour 15 mins')).toBe(75);
    expect(parseIsoDurationMinutes('45 min')).toBe(45);
    expect(parseIsoDurationMinutes('')).toBe(0);
  });

  it('parses recipeYield values into clamped servings', () => {
    expect(parseYieldServings('6 servings')).toBe(6);
    expect(parseYieldServings(['4-6 portions'])).toBe(4);
    expect(parseYieldServings(10)).toBe(10);
    expect(parseYieldServings(99)).toBe(48);
    expect(parseYieldServings('varies')).toBe(4);
  });

  it('parses ingredient lines into amount, unit, and name', () => {
    expect(parseIngredientLine('2 cups basmati rice')).toEqual({
      amount: '2',
      unit: 'cups',
      name: 'basmati rice',
    });
    expect(parseIngredientLine('- ½ tsp. turmeric powder')).toEqual({
      amount: '½',
      unit: 'tsp',
      name: 'turmeric powder',
    });
    expect(parseIngredientLine('Salt to taste')).toEqual({
      amount: '',
      unit: '',
      name: 'Salt to taste',
    });
  });

  it('extracts JSON-LD @graph Recipe with HowToSection steps', () => {
    const html = `
      <html>
        <head>
          <script type="application/ld+json">
            {
              "@context": "https://schema.org",
              "@graph": [
                { "@type": "WebPage", "name": "Ignored" },
                {
                  "@type": "Recipe",
                  "name": "Cozy Daal Chawal",
                  "description": "Comforting yellow lentils &amp; rice",
                  "prepTime": "PT10M",
                  "cookTime": "PT30M",
                  "recipeYield": "4 servings",
                  "recipeCategory": "Dinner",
                  "image": { "@type": "ImageObject", "url": "https://images.example.com/daal.jpg" },
                  "recipeIngredient": ["1 cup lentils", "2 tbsp ghee"],
                  "recipeInstructions": [
                    {
                      "@type": "HowToSection",
                      "name": "Prep",
                      "itemListElement": [
                        { "@type": "HowToStep", "text": "Rinse the lentils well." },
                        { "@type": "HowToStep", "text": "Simmer until tender." }
                      ]
                    }
                  ]
                }
              ]
            }
          </script>
        </head>
        <body></body>
      </html>
    `;

    const recipe = extractRecipeFromHtml(html, 'https://www.kitchenblog.example/daal-chawal');
    expect(recipe).not.toBeNull();
    expect(recipe?.title).toBe('Cozy Daal Chawal');
    expect(recipe?.subtitle).toBe('Comforting yellow lentils & rice');
    expect(recipe?.prepMinutes).toBe(10);
    expect(recipe?.cookMinutes).toBe(30);
    expect(recipe?.servings).toBe(4);
    expect(recipe?.category).toBe('Dinner');
    expect(recipe?.photoUrl).toBe('https://images.example.com/daal.jpg');
    expect(recipe?.source).toBe('kitchenblog.example');
    expect(recipe?.ingredients).toHaveLength(2);
    expect(recipe?.steps).toEqual(['Rinse the lentils well.', 'Simmer until tender.']);
    expect(recipe?.isPartial).toBe(false);
  });

  it('drops unsafe non-https images and falls back to OpenGraph tags', () => {
    const html = `
      <html>
        <head>
          <meta property="og:title" content="Simple Mango Lassi" />
          <meta property="og:description" content="Sweet yogurt drink" />
          <meta property="og:image" content="http://insecure.example.com/lassi.jpg" />
        </head>
        <body></body>
      </html>
    `;
    const recipe = extractRecipeFromHtml(html, 'https://drinks.example.com/lassi');
    expect(recipe).not.toBeNull();
    expect(recipe?.title).toBe('Simple Mango Lassi');
    expect(recipe?.photoUrl).toBe('');
    expect(recipe?.isPartial).toBe(true);
    expect(recipe?.ingredients).toEqual([]);
    expect(recipe?.steps).toEqual([]);
  });
});
