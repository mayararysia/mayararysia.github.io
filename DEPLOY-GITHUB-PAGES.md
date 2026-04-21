# Deploy no GitHub Pages

O projeto é estático e pode ser publicado pelo GitHub Pages sem build.

## Opção Recomendada: GitHub Actions

1. Confirme que os arquivos estão na branch `main`.

2. No GitHub, abra o repositório `mayararysia.github.io`.

3. Vá em `Settings` > `Pages`.

4. Em `Build and deployment`, selecione:

- Source: `GitHub Actions`

5. Faça commit e push:

```powershell
git add .
git commit -m "Finalize personal website"
git push origin main
```

6. Acompanhe em `Actions` > `Deploy GitHub Pages`.

7. A URL esperada para este repositório de usuário é:

```text
https://mayararysia.github.io/
```

## Opção Alternativa: Deploy pela Branch

Também é possível publicar diretamente pela branch `main`:

1. Vá em `Settings` > `Pages`.
2. Em `Build and deployment`, escolha `Deploy from a branch`.
3. Branch: `main`.
4. Folder: `/ (root)`.
5. Clique em `Save`.

## Atualizações Futuras

Para editar textos e links, altere `content/site-content.js`, faça commit e envie para `main`. O GitHub Pages publicará a nova versão.

## Domínio Personalizado

Se usar domínio próprio depois, adicione um arquivo `CNAME` na raiz com o domínio desejado e configure o DNS no provedor do domínio.
