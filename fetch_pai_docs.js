const https = require('https');
const fs = require('fs');

const urls = [
  'https://help.aliyun.com/zh/pai/developer-reference/api-pai-dsw-2022-01-01-overview',
  'https://help.aliyun.com/zh/pai/developer-reference/api-eas-2021-07-01-overview',
  'https://help.aliyun.com/zh/pai/developer-reference/dsw/',
  'https://help.aliyun.com/zh/pai/developer-reference/eas/'
];

function fetch(url) {
  return new Promise((resolve, reject) => {
    https
      .get(url, (res) => {
        let data = '';
        res.on('data', (chunk) => {
          data += chunk;
        });
        res.on('end', () => resolve(data));
      })
      .on('error', reject);
  });
}

async function main() {
  for (const url of urls) {
    try {
      const html = await fetch(url);
      const title = (html.match(/<title>(.*?)<\/title>/s) || [])[1] || '';
      console.log('\nURL', url, '\nTITLE', title);
      const idx = html.indexOf('window.__ICE_PAGE_PROPS__=');
      if (idx >= 0) {
        const end = html.indexOf('</script>', idx);
        const raw = html
          .slice(idx + 'window.__ICE_PAGE_PROPS__='.length, end)
          .trim()
          .replace(/;$/, '');
        const obj = JSON.parse(raw);
        console.log(JSON.stringify(obj).slice(0, 2500));
      } else {
        console.log('no props');
      }
    } catch (err) {
      console.error('ERR', url, err.message);
    }
  }
}

main();
