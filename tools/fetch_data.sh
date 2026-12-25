#!/usr/bin/env bash
# 下載製作字典用的開放資料到 data/（幾百 MB，不會進 Git）
set -euo pipefail
cd "$(dirname "$0")/.."
mkdir -p data/nltk_data/corpora data/tp
cd data
git clone --depth 1 https://github.com/skywind3000/ECDICT.git
git clone --depth 1 https://github.com/open-dict-data/ipa-dict.git
base=https://raw.githubusercontent.com/nltk/nltk_data/gh-pages/packages/corpora
for c in reuters brown webtext treebank inaugural gutenberg movie_reviews wordnet; do
  curl -fsSL -o "$c.zip" "$base/$c.zip"
done
python3 -m zipfile -e wordnet.zip nltk_data/corpora
cd tp
npm pack tatoeba-sentence-pairs-in-mandarin-chinese-english@0.20260520.0 --silent
tar xzf ./*.tgz
