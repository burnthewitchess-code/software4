# Velora — configurador para Attack Shark X11 (Windows 10/11)

Versão 0.1. Feita com Tauri 2 (Rust + interface web). Leve e sem dependências para o usuário final.

## O que funciona nesta versão
- **Home e Mouse:** detecta o X11 por cabo ou dongle 2.4 GHz (somente leitura, nada é enviado ao mouse) e mostra o status.
- **Wallpapers:** 4 wallpapers incluídos, prévia, suas próprias imagens (JPG, PNG, BMP) e aplicar como plano de fundo do Windows.
- **Perfis:** cada perfil guarda um wallpaper; ativar o perfil aplica o wallpaper.
- **Configurações:** tema escuro e claro, salvo entre execuções.

## O que está bloqueado de propósito
DPI, Performance (polling), Botões e Iluminação aparecem como "Indisponível". O protocolo do X11 para esses controles ainda não foi confirmado, e o app não envia comandos ao mouse sem isso.

## Como gerar o .exe e o instalador (sem instalar nada no PC)
1. Crie uma conta gratuita em github.com e um repositório novo (botão **New**). Pode ser privado.
2. Extraia este .zip. No repositório, clique em **Add file > Upload files** e arraste **todo o conteúdo** da pasta `velora` (inclusive a pasta `.github`).
3. Clique em **Commit changes**.
4. Abra a aba **Actions**, escolha **Compilar para Windows** e clique em **Run workflow**. Leva uns 10 a 15 minutos.
5. Ao terminar, abra a execução e baixe **Velora-Windows** em *Artifacts*. Dentro há o instalador (`Velora_0.1.0_x64-setup.exe`) e o `velora.exe`.

O Windows pode avisar "aplicativo não reconhecido" (SmartScreen) porque o instalador não é assinado. Clique em **Mais informações > Executar assim mesmo**.

## Checklist de teste (marque o que funcionou e me conte)
1. O app abre e o tema escuro aparece.
2. Com o mouse conectado, o status lateral mostra "Mouse conectado". Teste por cabo e depois pelo dongle.
3. Desconecte o mouse: em até 3 segundos o status muda para "não detectado".
4. Wallpapers: abra um, clique em **Aplicar no Windows** e confira a área de trabalho.
5. Adicione uma imagem sua e aplique.
6. Crie um perfil, escolha um wallpaper, ative.
7. Feche e abra o app: perfis, perfil ativo e tema continuam salvos.

## Estrutura
- `src/` interface (HTML, CSS, JavaScript)
- `src-tauri/src/main.rs` backend (detecção, wallpapers, perfis)
- `.github/workflows/build.yml` compilação automática no GitHub
