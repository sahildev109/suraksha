$root = "C:\Users\sahil salap\Desktop\_PROJECTS\suraksha_dft1"

Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\suraksha'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\suraksha'; npm run server"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\authority-app\client'; npm run dev"
Start-Process powershell -ArgumentList "-NoExit", "-Command", "Set-Location '$root\authority-app\server'; npm run dev"