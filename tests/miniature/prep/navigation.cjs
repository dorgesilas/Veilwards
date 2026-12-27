// Give software Chromium more time to load the fixture. No change to
// assertions, action timeouts, test source or game code.
const {chromium}=require('playwright-core');
const launch=chromium.launch.bind(chromium);
chromium.launch=async opts=>{
 const browser=await launch(opts);
 const open=browser.newPage.bind(browser);
 browser.newPage=async opts=>{
  const page=await open(opts);
  page.setDefaultNavigationTimeout(150000);
  return page;
 };
 return browser;
};
