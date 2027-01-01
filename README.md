# LOGER Logística · Homepage (protótipo)

Site estático (HTML + CSS + JS puro, sem build) recriado a partir das fotos do site de referência `LOGER - Teste`.

## Como abrir no PC e no celular (mesma rede Wi-Fi)

1. Extraia o zip numa pasta, por exemplo `C:\sites\loger-site`.
2. Abra o terminal nessa pasta e rode:
   ```
   python -m http.server 8080 --bind 0.0.0.0
   ```
   (sem Python: `npx serve -l 8080` também funciona)
3. No PC, abra `http://localhost:8080`.
4. Descubra o IP do PC na rede: no Windows, `ipconfig` e procure "Endereço IPv4" (ex.: `192.168.0.15`).
5. No celular, conectado ao mesmo Wi-Fi, abra `http://192.168.0.15:8080` (troque pelo seu IP).
6. Se o celular não abrir, libere o Python no Firewall do Windows para "Redes privadas" quando ele perguntar.

## Estrutura

```
index.html              todas as seções da página
assets/css/style.css    estilos (variáveis no topo, responsivo no fim)
assets/js/main.js       menu, busca, carrossel, revelar ao rolar e a animação do eLoger
assets/img/             imagens
```

## Seções

Header com menus suspensos e busca · Hero "Gente que move" · Sobre (desde 2005) · Nossos Negócios (4 cards) · Como Trabalhamos (5 etapas) · eLoger (celular + mão animados no scroll) · Ação Social · Comercial · Notícias (carrossel com setas) · Rodapé (ISO 9001, redes, links, privacidade, sede).

## Animação do eLoger

Está em `assets/js/main.js`, função `render(p)`. `p` vai de 0 a 1 conforme você rola a seção:

- 0 → 0.55: o celular desce até a palma.
- 0 → 0.40: a mão sobe de baixo.
- 0.34 → 0.92: polegar e os quatro dedos fecham, um de cada vez, até encostar na borda.
- Os textos da esquerda trocam na metade e os pontos da direita acendem em sequência.

A mão é recortada da foto original do site (`assets/img/hand/`), em camadas: `back.webp` (palma), `finger0` a `finger3` (os quatro dedos da esquerda) e `thumb.webp` (polegar). O celular é SVG, na frente da palma. Cada dedo e o polegar se afastam um pouco da borda e voltam até encostar. Para ajustar a abertura, mude `FINGER_SHIFT`, `FINGER_ANGLE`, `THUMB_SHIFT` e `THUMB_ANGLE` em `main.js`. A duração do efeito é a altura de `.eloger-track` no CSS (340vh no desktop, 300vh no celular). Quem usa "reduzir movimento" no sistema vê a mão já fechada.

## Imagens: trocar pelas originais

As fotos em `assets/img/` foram recortadas das fotos do monitor, com correção de perspectiva e redução do efeito moiré. Servem para o protótipo, mas a qualidade é baixa. Troque pelos arquivos originais da biblioteca de mídia do WordPress mantendo os mesmos nomes:

| Arquivo | Onde aparece | Tamanho sugerido |
|---|---|---|
| hero-worker.jpg | Hero (colaboradora de capacete) | 1200 × 1500 |
| neg-1.jpg a neg-4.jpg | Cards de Nossos Negócios | 1200 × 820 |
| social-1.jpg a social-3.jpg | Ação Social | 1200 × 1200 |
| news-1.jpg a news-3.jpg | Notícias | 1200 × 750 |

Os cards de negócios já têm o número (01–04) como selo em HTML. Nas fotos recortadas o número original aparece por baixo e fica coberto pelo selo; nas originais isso some.

## O que ainda é provisório

- Logo: desenhado em SVG só para o protótipo. Troque pelo arquivo oficial (símbolo `#logo-mark` no topo do `index.html`).
- Botão "Fale com nosso comercial": aponta para `comercial@exemplo.com.br`.
- Redes sociais, links do rodapé e submenus apontam para `#`.
- As notícias 4 e 5 do carrossel não existem no site de referência; foram colocadas para mostrar as setas funcionando.
- A fonte é a Figtree (Google Fonts). Sem internet, cai para a fonte do sistema.
