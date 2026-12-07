// Read-only runtime checks. Full mutation tests live in scripts/test-backend.mjs.
export interface TestResult { requirement:string; passed:boolean; details:string; }
export async function runDatabaseIntegrationTests():Promise<TestResult[]> {
  const checks=[['Database health','/api/health'],['Canonical categories','/api/categories'],['Published discovery','/api/discovery']];
  return Promise.all(checks.map(async([requirement,path])=>{
    try {const response=await fetch(path,{cache:'no-store'});const body=await response.json();const passed=response.ok&&(path==='/api/health'?body.database?.connected===true:path==='/api/discovery'?body.dbConnected===true:Array.isArray(body.categories));return {requirement,passed,details:passed?'Live API check passed.':body.error||'Live check failed.'};}
    catch{return {requirement,passed:false,details:'Unable to reach the application API.'};}
  }));
}
