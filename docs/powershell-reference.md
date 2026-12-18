# Windows PowerShell Developer Quick Reference

## Files & Search

```powershell
Get-ChildItem -Recurse -Filter "*.ts"
Select-String -Path "src\*.ts" -Pattern "TODO"
Get-Content app.log -Tail 50 -Wait
```

## Processes & Ports

```powershell
Get-NetTCPConnection -LocalPort 3000 | Select-Object LocalAddress, LocalPort, State, OwningProcess
Get-Process -Id <pid>
Stop-Process -Id <pid>
```

## Environment Variables

```powershell
# Current session only
$env:NODE_ENV = "development"

# Inspect PATH entries cleanly
$env:Path -split ';'
```
