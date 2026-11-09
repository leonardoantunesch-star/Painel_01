// Depois de empacotar: coloca o ícone e os dados da Eder Modas no .exe (sem precisar do Wine).
const fs = require('fs');
const path = require('path');
const ResEdit = require('resedit');

exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const nome = ctx.packager.appInfo.productFilename;
  const exe = path.join(ctx.appOutDir, `${nome}.exe`);
  const versao = ctx.packager.appInfo.version;
  const ntExe = ResEdit.NtExecutable.from(fs.readFileSync(exe), { ignoreCert: true });
  const res = ResEdit.NtExecutableResource.from(ntExe);
  const ico = ResEdit.Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'icon.ico')));
  const grupos = ResEdit.Resource.IconGroupEntry.fromEntries(res.entries);
  const id = grupos.length ? grupos[0].id : 1; const lang = grupos.length ? grupos[0].lang : 1033;
  ResEdit.Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, ico.icons.map((i) => i.data));
  const [vi] = ResEdit.Resource.VersionInfo.fromEntries(res.entries);
  if (vi) {
    const [a, b, c] = versao.split('.').map(Number);
    vi.setFileVersion(a, b, c, 0, 1033); vi.setProductVersion(a, b, c, 0, 1033);
    vi.setStringValues({ lang: 1033, codepage: 1200 }, { FileDescription: 'Painel Eder Modas', ProductName: 'Painel Eder Modas', CompanyName: 'Eder Modas', LegalCopyright: 'Eder Modas', OriginalFilename: `${nome}.exe`, InternalName: nome });
    vi.outputToResourceEntries(res.entries);
  }
  res.outputResource(ntExe);
  fs.writeFileSync(exe, Buffer.from(ntExe.generate()));
  console.log('  • ícone e dados do programa aplicados em', path.basename(exe));
};
