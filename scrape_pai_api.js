const https = require('https');
const fs = require('fs');

const urls = {
  dsw: 'https://help.aliyun.com/zh/pai/developer-reference/api-pai-dsw-2022-01-01-overview',
  eas: 'https://help.aliyun.com/zh/pai/developer-reference/api-eas-2021-07-01-overview'
};

function fetch(url) {
  return new Promise((resolve, reject) => {
    https.get(url, (res) => {
      let data = '';
      res.on('data', (chunk) => (data += chunk));
      res.on('end', () => resolve(data));
    }).on('error', reject);
  });
}

function extractJson(html) {
  const marker = 'window.__ICE_PAGE_PROPS__=';
  const start = html.indexOf(marker);
  const end = html.indexOf('</script>', start);
  return JSON.parse(html.slice(start + marker.length, end).trim().replace(/;$/, ''));
}

function stripTags(s) {
  return s
    .replace(/<span class=\"help-letter-space\"><\/span>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim();
}

function parseOverview(content) {
  const sections = [...content.matchAll(/<section class=\"section\"[^>]*>\s*<h2[^>]*>(.*?)<\/h2>([\s\S]*?)<\/section>/g)];
  const result = [];
  for (const [, sectionTitle, sectionHtml] of sections) {
    const rows = [...sectionHtml.matchAll(/<tr[^>]*>\s*<td[^>]*>\s*(?:<span[^>]*>)?(?:<a [^>]*>)?([^<]+)(?:<\/a>)?(?:<\/span>)?\s*<\/td>\s*<td[^>]*>\s*(?:<span[^>]*>)?([\s\S]*?)(?:<\/span>)?\s*<\/td>\s*<td[^>]*>\s*(?:<span[^>]*>)?([\s\S]*?)(?:<\/span>)?\s*<\/td>\s*<\/tr>/g)];
    const apis = rows
      .map((m) => ({ api: stripTags(m[1]), title: stripTags(m[2]), desc: stripTags(m[3]) }))
      .filter((x) => x.api && x.api !== 'API');
    result.push({ section: stripTags(sectionTitle), apis });
  }
  return result;
}

async function main() {
  const out = {};
  for (const [name, url] of Object.entries(urls)) {
    const html = await fetch(url);
    const props = extractJson(html);
    const content = props.docDetailData.storeData.data.content;
    out[name] = {
      url,
      product: name === 'dsw' ? 'pai-dsw/2022-01-01' : 'eas/2021-07-01',
      sections: parseOverview(content)
    };
  }
  fs.writeFileSync('pai_api_summary.json', JSON.stringify(out, null, 2));
  console.log('saved pai_api_summary.json');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
