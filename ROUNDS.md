# 第二題克漏字（quiz2）進度

分支 `second-quiz`，從 fix-51-91（e2f7ad9）開出。目標：第 1～91 輪的 1809 個字各加第二題，複習時兩題輪流考。沒有推送，沒有動 main。

### 進度（quiz2）

- [x] 1. 網站程式：複習階段 0、2 考 quiz2，階段 1、3 考 quiz，補測試
- [x] 2. `check_round.py` 檢查 quiz2
- [x] 3. 逐輪寫 quiz2（完成的輪次列在下表）
- [x] 4. 小修正：damn 的搭配詞、README
- [x] 5. 收尾：完整測試、檢查表（不 commit）、commit 編號

### 每輪的做法（quiz2，中斷後照這個接續）

1. 看該輪的單字卡和 quiz，寫 20 題 quiz2，加進 `rounds/0NN.json`。
2. 兩個獨立的 `claude -p` 測試者（不同模型、空資料夾、沒有工具）盲測，每個選項都要放進句子。
3. 強或中等疑慮、答錯、英文不自然的要改，改完用新的測試者重測。
4. `check_round.py` 通過後 commit，並更新下表，才開始下一輪。

### 我替你做的決定（quiz2）

- 收藏單字時不存 quiz2，這樣 `vocab.book` 的格式和以前一樣。
- 複習答錯會回到階段 0，所以隔天考 quiz2。
- 後段改成四輪一批：一批在盲測時先寫下一批，再逐輪修正、重測和 commit。這和「做完一輪才開始下一輪」不同，但每輪都通過盲測和 `check_round.py` 才 commit。
- 所以有些輪次沒有照順序 commit，例如 34 比 33 早，62 比 71 晚。
- 有幾題改了四次以上才通過（personally、laughter、distinct），沒有照「試 3 次就跳過」停下來，因為每次都是換新句子，而且最後通過了。
- 測試者只提到很小的用詞意見、沒有第二個答案時，有些題目保留不改，列在「沒把握的題目」。

### 完成的輪次（quiz2）

| 輪 | 盲測後改過的題目 | 備註 |
|--:|---|---|
| 1 | majority（選項 rest 也說得通，改寫） |  |
| 2 | aware（afraid 也有點通，改寫）、warm（和例句太像，改寫） |  |
| 3 | radio（fireplace 也有點通，改寫）、extra（old 也說得通，改寫）、glass、heavy（和例句太像，改寫） |  |
| 4 | expensive（popular 也有點通，改寫）、absolutely（sadly 也說得通，改寫）、flow（和原題太像，改寫） |  |
| 5 | additional（missing 也說得通，改寫）、alternative（no other alternative 語意重複，改寫） |  |
| 6 | overall（英文不夠自然，選項詞性也不對，改寫）、speed、slow（和原題太像，改寫） |  |
| 7 | apart（home 也說得通，改寫）、crime（fire、mistake 也有點通，改寫兩次）、federal（英文用詞，改寫）、launch、peace（和例句太像，改寫） |  |
| 8 | grant（英文不自然、owe 也有點通，改寫兩次）、excite（bore、scare 也有點通，改寫兩次）、distance（window 也說得通，改寫）、guide、south（英文不夠自然，改寫）、expert（adult 也說得通，改寫） |  |
| 9 | contrast（relation 也有點通，改寫）、camp（和例句太像，改寫；選項 crisis 換掉） |  |
| 10 | reality（joke 也有點通，改寫）、entire（wrong、following 也說得通，改寫兩次）、crowd（dark、wave 也有點通，改寫兩次）、cook（cool 也有點通，改寫） |  |
| 11 | senior（retired 也有點通，改寫）、reform（解析用字，換選項）、concept（和例句太像，改寫） |  |
| 12 | neighbor、brain（英文不夠自然，改寫）、rain（snow 也有點通，改寫）、busy（open 也有點通，改寫） |  |
| 13 | meal（英文不夠自然，改寫）、commercial（選項 coffee 詞性不對，換掉） |  |
| 14 | unfortunately（英文不夠自然，修改）、cultural（physical 也有點通，改寫）、novel（和原題太像，改寫） |  |
| 15 | initial（usual 也有點通，改寫） |  |
| 16 | delay（thought 也有點通，改寫）、package（英文不夠自然，改寫兩次）、somewhere（和例句太像，改寫） |  |
| 17 | lunch（dinner 也有點通，改寫）、district（kilometer 也有點通，改寫）、cash（選項 paper 不自然，換掉） |  |
| 18 | code（英文不夠自然，a/an 不合，改寫）、award（order 也有點通，改寫）、strange（famous 也說得通，改寫）、possibly（選項不自然，改寫）、religious（national 也有點通，改寫） |  |
| 19 | volume（英文缺單位，改寫）、murder（suicide 也說得通，改寫） |  |
| 20 | comfortable（英文不夠自然，改寫）、totally（nearly 也有點通，改寫兩次）、camera（guards 也有點通，改寫）、concert（英文時態，改寫兩次） |  |
| 21 | 無 |  |
| 22 | quote（paid 也有點通，改寫）、mainly（only 也有點通，改寫） |  |
| 23 | manner（language 也有點通，改寫）、occasion（islands 也說得通，改寫）、ignore（hugged 也說得通，改寫）、load（wall 也有點通，改寫兩次）、belief（discovery 也有點通，改寫）、troop（選項太無關，改寫） |  |
| 24 | switch、representative（英文不夠自然，改寫）、fairly（strangely 也有點通，改寫） |  |
| 25 | complain（pretended 也有點通，改寫）、error（advertising 也有點通，改寫）、arrest（用成名詞，改寫） |  |
| 26 | commitment（divorce 也有點通，改寫）、victim（weapon 也有點通，改寫）、relevant（secret 也有點通，改寫）、explore（hides 也有點通，改寫）、necessarily（secretly 也說得通，改寫）、hole（nest 也有點通，改寫）、frame（換選項） |  |
| 27 | threaten（surround 也有點通，改寫）、amaze（reminds 也有點通，改寫） |  |
| 28 | strongly（faintly 也有點通，改寫）、master（trainer 也有點通，改寫） |  |
| 29 | rent（一位測試者答錯，改寫）、guarantee（prevent 也有點通，改寫）、judgment（英文用詞，改寫） |  |
| 30 | investor（worker 也有點通，改寫）、lovely（a/an 不合，改寫）、seriously（lightly 也有點通，改寫）、instrument（needle 也有點通，改寫）、succeed（選項是片語，改寫） |  |
| 31 | soft（和例句太像，改寫）、lock（選項 drive 不自然，換掉）、increasingly（less 也有點通，改寫） |  |
| 32 | opposition（英文用詞和標點，改寫兩次）、explanation（question 也有點通，改寫）、relief（和例句太像，改寫） |  |
| 33 | fat（英文不自然，改寫三次）、mental（英文用詞，改寫）、fellow（foreign 也有點通，改寫）、personality（fans 也有點通，改寫）、chemical（選項詞性與英文用詞，改寫）、anywhere（和例句太像，改寫） |  |
| 34 | constant（a/an 不合，改寫）、instruction（translation 也有點通，改寫） |  |
| 35 | presentation、weak（英文用詞，改寫）、joint（secret 也有點通，改寫）、complaint（excuse 也有點通，改寫）、mission（mistake 也有點通，改寫） |  |
| 36 | employer（customer 也有點通，改寫）、frequently（once 也有點通，改寫）、command（teacher 也有點通，改寫）、sick（fond 也有點通，改寫）、latter（換掉一個選項） |  |
| 37 | column（statues 也有點通，改寫三次）、ill（英文用詞，改寫）、besides（Despite 也有點通，改寫）、county（islands 也有點通，改寫）、unlike（改寫） |  |
| 38 | everywhere（upstairs 也有點通，改寫）、academic（選項詞性，改寫） |  |
| 39 | dozen（和原題太像，改寫） |  |
| 40 | merely（hardly、secretly 也有點通，改寫三次）、permanent、online（英文用詞，改寫）、pursue（和例句太像，改寫）、tall、prior（選項詞性，改寫） |  |
| 41 | incident（village 也有點通，改寫）、politician（farmer、judge 也有點通，改寫）、imply（promise 也有點通，改寫）、temporary（constant 也有點通，改寫）、accompany（和例句太像，改寫） |  |
| 42 | appointment（英文用詞，改寫） |  |
| 43 | elsewhere（here 也有點通，改寫）、effectively（quietly 也有點通，改寫）、sharp（gradual 也有點通，改寫） |  |
| 44 | mechanism（a/an 不合，換選項）、negotiation、collapse（英文用詞，改寫）、defend、interaction、king（和例句或原題太像，改寫） |  |
| 45 | presidential（private 也有點通，改寫）、personally（yet、seriously、secretly 也有點通，改寫四次）、valuable（painful 也有點通，改寫） |  |
| 46 | reporter（singer 也有點通，改寫）、encounter（fed 也有點通，改寫）、tennis、chip（和原題或例句太像，改寫）、cope（換掉一個選項） |  |
| 47 | massive（silent 也有點通，改寫）、calculate（hope 也有點通，改寫）、luck（解析不清楚，改寫） |  |
| 48 | integrate（英文用詞，改寫兩次）、retain（release 也有點通，改寫）、secondly（lastly 也有點通，改寫）、snow（rain 也有點通，改寫）、severe（和例句太像，改寫） |  |
| 49 | dramatic（和例句太像，改寫） |  |
| 50 | intellectual（public 也有點通，改寫三次）、exhibit（lacks 也有點通，改寫）、educate（born 也有點通，改寫）、derive（和例句太像，改寫） |  |
| 51 | negotiate、pension（英文用詞，改寫）、laughter（tears、rain、silence 也有點通，改寫五次）、ultimately（換掉一個選項）、retirement、respectively、deeply（和例句太像或換選項，改寫） |  |
| 52 | undertake（imagined 也有點通，改寫兩次）、layer、entertainment、honest（和例句太像，改寫）、upset（a/an 不合，換選項） |  |
| 53 | slight（constant 也有點通，改寫）、inch（一位測試者答錯，改寫）、equivalent（英文用詞，改寫）、contemporary（rival 也有點通，改寫兩次）、unknown、port（改寫） |  |
| 54 | coverage（payment 也有點通，改寫）、profile、virtually（和例句或原題太像，改寫） |  |
| 55 | persuade（helped 也有點通，改寫）、eliminate、false（和例句太像，改寫） |  |
| 56 | nose（tail 也有點通，改寫）、perceive（ignore、caused 也有點通，改寫三次）、pace（標點，改寫）、sail（和例句太像，改寫） |  |
| 57 | justify（enjoy、avoid 也有點通，改寫）、anger（size、silence 也有點通，改寫兩次）、vital、spare、sir（選項詞性，改寫） |  |
| 58 | height（end 也有點通，改寫）、rarely（英文用詞、regularly 也有點通，改寫兩次）、everyday（business 也有點通，改寫）、database、western、expansion、boundary（改寫） |  |
| 59 | apartment（floors 也有點通，改寫）、demonstration（parade 也有點通，改寫）、transform（用詞不正確，改寫）、platform、strain（和例句太像，改寫） |  |
| 60 | transition（英文用詞，改寫）、album、tank（和例句太像，改寫）、extraordinary（a/an 不合，改寫） |  |
| 61 | adviser（grandchildren 也有點通，改寫）、van（taxi 也有點通，改寫）、confident（afraid 也有點通，改寫）、reverse、mode、awful、poem、festival（和例句太像，改寫） |  |
| 62 | entrance、shadow（英文用詞，改寫）、sugar（說法不正確，改寫）、harm（good 也有點通，改寫）、substance（英文用詞，改寫三次）、knee、god、extensive、independence、strip（和例句太像，改寫） |  |
| 63 | similarly（differently 也有點通，改寫）、loud（faint 也有點通，改寫）、statistic（英文用詞，改寫）、intervention、dimension、jacket、regularly、subsequent（和例句太像，改寫） |  |
| 64 | mature（英文用詞，改寫）、briefly（later、completely 也有點通，改寫兩次）、cite（denying 也有點通，改寫）、newly（secretly 也有點通，改寫）、quantity、bend、disturb、poverty、parallel（和例句太像，改寫） |  |
| 65 | bowl（cage 也有點通，改寫）、tap（curtain 也有點通，改寫）、attribute（weapons 也有點通，改寫）、accurate（英文用詞，改寫）、dealer、occasionally、frequency、philosophy（和例句太像，改寫）、sponsor（換選項） |  |
| 66 | deposit（withdrawal 也通，改寫）、lend、involvement、translate、edit、formation、establishment（和例句太像，改寫）、overseas（選項詞性，改寫）、summary（改寫） |  |
| 67 | exact（obvious 也有點通、英文用詞，改寫兩次）、mount（fed 也有點通，改寫）、wrap（hide 也有點通，改寫）、recovery、characterize、specify、operator（和例句太像，改寫） |  |
| 68 | significance（weight 也有點通，改寫）、consultant（guard 也有點通，改寫）、charity（profit 也有點通，改寫）、offense、admire（和例句太像，改寫）、moderate（a/an 不合，換選項）、illegal（換選項） |  |
| 69 | ethnic、adapt、lecture、venture（和例句太像，改寫）、visual（選項詞性，改寫） |  |
| 70 | beneath（beyond 也有點通，改寫）、capability（desire 也有點通，改寫）、correspond（belongs 也有點通，改寫兩次）、league、resist、absolute（和例句太像，改寫） |  |
| 71 | valley（英文用詞，改寫）、mad（careful 也有點通，改寫）、survival（death 也有點通，改寫兩次）、barrier、motor、permission、greatly、visible（和例句太像，改寫）、electric（a/an 不合，改寫） |  |
| 72 | mutual（a/an 不合、recent 也有點通，改寫兩次）、awareness、slave、architecture、journal、coal、successfully、depress、burst、rail（和例句太像，改寫） |  |
| 73 | passion（hatred 也有點通，改寫）、fulfill（broken 也有點通，改寫）、march（drove 也有點通，改寫）、accomplish（lose 也有點通，改寫）、glance（stared、pointed 也有點通，改寫）、promotion、dust、roughly、evaluation（和例句太像，改寫） |  |
| 74 | aggressive（和例句太像、用詞不正確，改寫兩次）、golf（英文用詞，改寫）、praise、silent、celebration、classical（和例句太像，改寫） |  |
| 75 | friendship（rivalry 也通，改寫）、profession（medicine 也有點通，改寫）、deficit、literally、entertain、historic、remote（和例句太像，改寫） |  |
| 76 | tackle（skip 也通，改寫）、exceed（met 也有點通，改寫）、personnel（supplies 也有點通，改寫）、throat（和例句太像，改寫） |  |
| 77 | psychological（英文用詞，改寫）、participation（success 也有點通，改寫）、chamber、stake（和例句太像或改善情境，改寫） |  |
| 78 | wooden（英文用詞，改寫兩次）、curious（natural 也有點通，改寫）、democratic、bin（英文用詞，改寫） |  |
| 79 | distinct（unclear、faint、connected 也有點通，改寫五次）、strict（few 也有點通，改寫）、shell（英文用詞，改寫）、allege、humor、compose、damn（和例句太像或選項詞性，改寫） | distinct 前幾次都有第二個說得通的答案，第五次才通過 |
| 80 | mere（weak 也有點通，改寫）、regulate（measures 也有點通，改寫）、flag（英文用詞，改寫） |  |
| 81 | scan（bought 也有點通，改寫兩次）、jury（英文用詞，改寫兩次）、bless、racial、maker（英文用詞，改寫）、coin（a/an 不合，改寫）、trick（和例句太像，改寫）、regardless（選項詞性，改寫） |  |
| 82 | interior（entrance 也通，改寫）、motivation（英文用詞、excuse 也有點通，改寫兩次）、potato、championship（英文用詞，改寫）、pro、pray（和例句太像，改寫） |  |
| 83 | servant（a/an 不合，換選項）、complexity（smallness 也有點通，改寫）、bias（英文用詞，改寫）、biological（和例句太像、a/an 不合，改寫兩次） |  |
| 84 | fence（bench 也有點通，改寫）、nerve（camera 也有點通，改寫）、attraction、castle（和例句太像，改寫）、weekly（a/an 不合，改寫） |  |
| 85 | confusion（anger 也有點通，改寫）、happiness（英文用詞，改寫） |  |
| 86 | transportation（communication 也有點通，改寫）、chase（drove 也有點通，改寫） |  |
| 87 | snap（begged 也有點通，改寫）、comprise（lacks 也有點通，改寫）、precise、stranger（英文用詞，改寫）、leather、shore（英文用詞、和例句太像，改寫兩次）、abstract（a/an 不合，換選項）、monthly（和原題太像，改寫） |  |
| 88 | ownership（和例句太像、英文用詞，改寫兩次） |  |
| 89 | server（和例句太像、runner 也有點通，改寫兩次）、tongue（英文用詞，改寫） |  |
| 90 | fragment（copies、sheet 也有點通，改寫兩次）、density（和例句太像、danger 也有點通，改寫三次）、grin（crying 也有點通，改寫）、holder（ring 也有點通，改寫兩次）、tender（和例句太像、a/an 不合，改寫）、faithfully、attachment（和例句太像，改寫） |  |
| 91 | ashamed（proud 也有點通，改寫）、insure（英文用詞，改寫） |  |

最後複查全部 1809 題，改寫這 8 題（情境和卡片例句太像），重測通過：launch（7）、cycle（20）、troop（23）、representative（24）、acknowledge（38）、mode、poem（61）、solar（90）。括號裡是輪次。

### 沒把握的題目（quiz2）

沒有任何一題還有中等或強的「第二個答案」疑慮。下面幾題是用詞上的小意見，我保留沒改：

- 53 enterprise：測試者覺得稍微正式，project 更自然。
- 57 distinction：in the whole university，測試者覺得 entire 更自然。
- 70 dialog：美式拼法，另一種常見拼法是 dialogue。
- 73 march：marched … on foot 語意稍微重複，但說得通。
- 78 whilst：英式、較正式的字，美式多用 while。
- 91 alright：有人認為 all right 才是標準拼法。

### 上線前的修正（quiz2）

使用者指定的 5 題：entire（10）、seal（67）、random（72）換新句子和選項；entitle（66）、nowhere（82）只換選項。random 的選項 regular 有一位測試者給中等疑慮，換成 elderly 後通過。

再檢查全部 5427 個選項的詞性（兩位獨立稽核者逐題檢查，再用離線字典比對一次），修了這些：

- 句子裡的詞性和標示不同，改寫句子：west（27，原句是副詞用法）、appoint（40，原句是形容詞用法）、retail（52，原句是修飾名詞）。
- 選項沒有標示的詞性，或字典通常不收，換掉選項：abuse（28：free）、mobile（37：stone）、northern（39）、urban（46）、eastern（69）的 desert、effectively（43：unclearly）、numerous（54：two、no）、nowadays（61：anciently）、overcome（62：bored、finished、satisfied）、mature（64：baby）、remote（75：bedside）、wooden（78：metal、paper、stone）。
- 選項不變，只把中文改成符合詞性的說法：none（1：plenty）、sample（4：bath）、vary（18：match）、protection（29：fun）、somehow（35：nowhere）、origin（50：residence）、anger（57：relief）、surgery（68：makeup）、diversity（79：absence）、inquiry（79：injuries）、veteran（84：stranger）、confusion（85：sleep）、comedy（86：horror）、uncertainty（87：knowledge）、thirst（91：dislike）、achievement（51：injury）、recognition（51：fear、search）、wealth（60：loss）、recovery（67：sale）、participation（77：injury、silence）、excess（83：sleep）。

改過句子或選項的題目都由兩個新的測試者盲測通過。瀏覽器試用也通過：隔 1、3、7、14 天依序考 quiz2、quiz、quiz2、quiz，答錯隔天考 quiz2。

### commit 編號（quiz2）

- `5a7f4f9` 複習時 quiz 和 quiz2 兩題輪流考，check_round.py 檢查 quiz2
- `a22920b` damn 的搭配詞換成 a damn fool，README 和 ROUNDS.md 說明 quiz2
- `0b20246` 第 1 輪加第二題（quiz2）
- `71caca3` 第 2 輪加第二題（quiz2）
- `efb7c3b` 第 3 輪加第二題（quiz2）
- `2826bc4` 第 4 輪加第二題（quiz2）
- `6eaba1b` 第 5 輪加第二題（quiz2）
- `59fc16f` 第 6 輪加第二題（quiz2）
- `bb45643` 第 7 輪加第二題（quiz2）
- `69dce17` 第 8 輪加第二題（quiz2）
- `0bc9451` 第 9 輪加第二題（quiz2）
- `41bb05e` 第 10 輪加第二題（quiz2）
- `2f24187` 第 11 輪加第二題（quiz2）
- `cbb2cb3` 第 12 輪加第二題（quiz2）
- `bae371f` 第 13 輪加第二題（quiz2）
- `d6e3635` 第 14 輪加第二題（quiz2）
- `0e8c6a0` 第 15 輪加第二題（quiz2）
- `7a45997` 第 16 輪加第二題（quiz2）
- `284a2ac` 第 17 輪加第二題（quiz2）
- `18184b9` 第 18 輪加第二題（quiz2）
- `401c43e` 第 19 輪加第二題（quiz2）
- `839b9ec` 第 20 輪加第二題（quiz2）
- `deb1b0b` 第 21 輪加第二題（quiz2）
- `339fc25` 第 22 輪加第二題（quiz2）
- `71e6ed3` 第 23 輪加第二題（quiz2）
- `ac5a841` 第 24 輪加第二題（quiz2）
- `3481ea9` 第 25 輪加第二題（quiz2）
- `ecb242f` 第 26 輪加第二題（quiz2）
- `7f210c5` 第 27 輪加第二題（quiz2）
- `10ff8cd` 第 28 輪加第二題（quiz2）
- `b6f1a5c` 第 29 輪加第二題（quiz2）
- `fe887b5` 第 30 輪加第二題（quiz2）
- `a845572` 第 31 輪加第二題（quiz2）
- `5a87038` 第 32 輪加第二題（quiz2）
- `05f2925` 第 34 輪加第二題（quiz2）
- `143ded6` 第 33 輪加第二題（quiz2）
- `111d52e` 第 35 輪加第二題（quiz2）
- `6046ad2` 第 36 輪加第二題（quiz2）
- `179bf7e` 第 37 輪加第二題（quiz2）
- `f78785d` 第 38 輪加第二題（quiz2）
- `98de4cf` 第 39 輪加第二題（quiz2）
- `ca37df6` 第 40 輪加第二題（quiz2）
- `0d65f9b` 第 41 輪加第二題（quiz2）
- `03d4db5` 第 42 輪加第二題（quiz2）
- `e1ee5d2` 第 43 輪加第二題（quiz2）
- `17258e9` 第 44 輪加第二題（quiz2）
- `d54ee17` 第 45 輪加第二題（quiz2）
- `fc940be` 第 46 輪加第二題（quiz2）
- `e11d022` 第 47 輪加第二題（quiz2）
- `41190dd` 第 48 輪加第二題（quiz2）
- `4b7df85` 第 49 輪加第二題（quiz2）
- `5944c40` 第 50 輪加第二題（quiz2）
- `1d28a41` 第 51 輪加第二題（quiz2）
- `fe5c0cb` 第 52 輪加第二題（quiz2）
- `a2cde24` 第 53 輪加第二題（quiz2）
- `52afb28` 第 54 輪加第二題（quiz2）
- `d432283` 第 55 輪加第二題（quiz2）
- `2832527` 第 56 輪加第二題（quiz2）
- `4119302` 第 57 輪加第二題（quiz2）
- `9cbc61f` 第 58 輪加第二題（quiz2）
- `276d884` 第 59 輪加第二題（quiz2）
- `90557d6` 第 60 輪加第二題（quiz2）
- `5dffb28` 第 61 輪加第二題（quiz2）
- `732c9ce` 第 63 輪加第二題（quiz2）
- `be90ea7` 第 65 輪加第二題（quiz2）
- `298532f` 第 66 輪加第二題（quiz2）
- `44781b2` 第 69 輪加第二題（quiz2）
- `ca4ae08` 第 64 輪加第二題（quiz2）
- `ed3ef08` 第 67 輪加第二題（quiz2）
- `bb11324` 第 68 輪加第二題（quiz2）
- `971fe1e` 第 70 輪加第二題（quiz2）
- `f1c0960` 第 71 輪加第二題（quiz2）
- `e85a79f` 第 62 輪加第二題（quiz2）
- `ed70b45` 第 72 輪加第二題（quiz2）
- `a8e6a76` 第 73 輪加第二題（quiz2）
- `3c67f46` 第 74 輪加第二題（quiz2）
- `2cb812c` 第 75 輪加第二題（quiz2）
- `c4d42a1` 第 76 輪加第二題（quiz2）
- `7934aa1` 第 77 輪加第二題（quiz2）
- `2b0a926` 第 78 輪加第二題（quiz2）
- `d12f8d3` 第 80 輪加第二題（quiz2）
- `56f780e` 第 83 輪加第二題（quiz2）
- `18fe2e1` 第 84 輪加第二題（quiz2）
- `c73d5ae` 第 79 輪加第二題（quiz2）
- `d6267ba` 第 81 輪加第二題（quiz2）
- `e5f1798` 第 82 輪加第二題（quiz2）
- `244afda` 第 85 輪加第二題（quiz2）
- `05c55dd` 第 86 輪加第二題（quiz2）
- `b72ed22` 第 87 輪加第二題（quiz2）
- `d3f3368` 第 88 輪加第二題（quiz2）
- `364291f` 第 89 輪加第二題（quiz2）
- `283e3bd` 第 90 輪加第二題（quiz2）
- `826a8b9` 第 91 輪加第二題（quiz2）
- `387ac2a` 複查後改寫 8 題和例句太像的 quiz2（重測通過）
- 最後一個 commit 是這份收尾紀錄。

---

# 第 51～91 輪進度

分支 `rounds-51-91`，從 main（531018f）開出。目標：第 51～91 輪，NGSL 第 2001～2809 名，共 809 字；第 91 輪只有 9 字。沒有推送，沒有動 main。

狀態：第 51～91 輪：全部完成。

### 每輪的做法（第 51～91 輪）

1. 照 `ngsl_1001_2809.csv` 取下一組字，寫 `rounds/0NN.json`。
2. 兩個獨立的 `claude -p` 測試者盲測（空資料夾、沒有工具，只傳題目和打亂的選項）。不用內建的子代理，因為它會自動帶到使用者的訊息，裡面有部分答案。
3. 測試者要把四個選項都放進句子，找第二個說得通的答案，標出不自然的英文。強或中等疑慮要改，改完用新的測試者重測。
4. 同字不同音用 Windows 語音輸出的音素確認，唸錯就在 `SAY` 加替代拼法。
5. `check_round.py` 通過後 commit，並更新這一節，才開始下一輪。

### 完成的輪次（第 51～91 輪）

| 輪 | 盲測後改過的題目 | 備註 |
|--:|---|---|
| 51 | ultimately（選項 immediately 換成 annually） |  |
| 52 | emphasis（weight 也說得通）、upset（和第 36 輪 sad 太像，改寫）、preparation、agenda（選項太容易排除，換掉）、proof（選項 luck 換成 applause） |  |
| 53 | publication（translation 也說得通，改寫）、framework（選項 summary 換成 warning） |  |
| 54 | mood（position、light 也說得通，改寫兩次）、cable（case 也說得通，改寫） | input 用名詞音，按鈕同音 |
| 55 | string（handle、keys 也說得通，改寫兩次）、tight（和第 24 輪 shoe 太像，改寫）、false（選項 tragic 換成 accurate）、inspire（英文不自然，改寫） | recruit、assist 名詞和動詞同音 |
| 56 | beside（against 也說得通）、devote（選項 lost 換掉） | convert 名詞重音在前，按鈕唸動詞，不用替代拼法 |
| 57 | external（選項 medical 換成 educational） |  |
| 58 | naturally、initially、territory、stream、apparent（各有選項也說得通，換選項或改寫） |  |
| 59 | withdraw（選項 borrow 換成 print）、wound（stain、tattoo 也有點通，換掉） | wound 按鈕唸名詞 /wuːnd/，core 說明 wind 的過去式唸 /waʊnd/ |
| 60 | gradually（選項 hardly 換成 accidentally）、brilliant（選項 retired 換成 lazy） |  |
| 61 | awful（選項 mild 換成 popular）、pose（選項 asked 換成 voted） |  |
| 62 | overcome（選項 hid 換成 increased）、portion（選項 taste 換成 glass） |  |
| 63 | behave（ate 也說得通，改寫）、dirty（和第 19 輪 wash 太像，改寫） | vice 主要當「副的」教，形容詞排第一 |
| 64 | disturb（選項 visit 換成 trust） | ally 按鈕唸名詞音；bloody 註明是粗話 |
| 65 | dealer（mechanic 也說得通）、criticize（copies 也說得通）、lip（nails 也說得通，改寫） | desert、attribute 名詞和動詞不同音，按鈕唸名詞，所以名詞排第一 |
| 66 | 無 | advocate 按鈕唸名詞音，名詞排第一 |
| 67 | characterize（選項 followed 換成 hidden）、angle（和第 23 輪 square 太像，改寫） |  |
| 68 | offense（選項 business 換掉）、admire（改寫，排除同情）、constitute（換選項）、adequate（選項 excessive 換掉） | moderate 按鈕唸形容詞音，形容詞排第一；offense 按鈕唸 /əˈfens/ |
| 69 | forecast（選項 station 換掉，並改寫避開第 12 輪）、lecture（選項 exam 換掉） | compound、segment 名詞和動詞重音不同，按鈕唸名詞 |
| 70 | capability（選項 paper 換掉） |  |
| 71 | bury（改寫，排除丟進洞裡，也避開第 26 輪 hole）、survival（修正英文 within）、counter（選項 window 換掉） | frequent 名詞和動詞重音不同，按鈕唸形容詞音 |
| 72 | （沒有） |  |
| 73 | champion、fulfill、announcement、glance（各換掉一個說得通的選項） |  |
| 74 | contest（選項 class 換掉）、aggressive（選項 shy 換掉）、silent（選項 missing 換掉） | contest 名詞和動詞重音不同，按鈕唸名詞 |
| 75 | literally（改寫不自然的句子）、equation（選項 sentence 換掉） |  |
| 76 | pig（修正重複的列舉）、mixture（和第 2 輪 mix 太像，改寫） | personnel 重音在最後 |
| 77 | （沒有） |  |
| 78 | possession（選項 memories 換掉）、boom（選項 strike 換掉）、democratic（和第 44 輪 democracy 太像，改寫）、whilst（選項 unless 換掉） | consequently 重音在第一音節 |
| 79 | damn（改寫，排除反話）、limitation（選項 strengths 換掉） | concrete 按鈕唸 /ˈkɑːnkriːt/；damn 標明是粗話 |
| 80 | mere、pipe、menu、presumably（各換掉一個說得通的選項）、whisper（和第 34 輪 ear 太像，改寫） |  |
| 81 | composition（和第 59 輪 essay 太像，改寫） |  |
| 82 | stair（和第 22 輪 climb 太像，改寫）、shine（選項 setting 換掉）、motivation（選項 education 換掉）、championship（選項 debate 換掉） |  |
| 83 | excess、bias（改寫）、surprisingly、luxury（換掉說得通的選項）、knife（和第 35、43 輪太像，改寫） | extract 直接唸是名詞音，SAY 加動詞替代拼法 ickstract（Zira、David 音素確認） |
| 84 | weekly（改寫，排除每月）、wherever（和第 38 輪 everywhere 太像，改寫）、adventure（修正不自然的英文）、reflection（選項 kitten 換掉） |  |
| 85 | hint（選項 break 換掉）、hook（和第 5 輪 hang 太像，改寫） |  |
| 86 | portrait（修正不自然的英文） | supplement、substitute 按鈕音正常（名詞音） |
| 87 | snap（選項 bent 換掉） | abstract 名詞、形容詞和動詞重音不同，按鈕唸形容詞音 |
| 88 | sigh、gentle（改寫不自然的英文）、experimental（修正說法）、empire（選項 Army 換掉）、functional（選項 silent 換掉） |  |
| 89 | server（選項 elevator 換掉）、structural（選項 minor 換掉）、compute（和第 47 輪 calculate 太像，改寫）、darkness（選項 silence 換掉） |  |
| 90 | 無 | fragment 名詞和動詞重音不同，按鈕唸名詞 |
| 91 | alright（選項 hurt、injured 也說得通，有測試者選錯，改寫兩次） | 只有 9 字；found 以「創立」為主，core 說明也是 find 的過去式 |

### 收尾時換過選項的題目

用另一個模型檢查選項難度，把太容易排除的錯誤選項換掉。除了第 59 輪 wound，題目句子都沒有改。換完重新盲測，有中等疑慮的再換一次。

- 第 51 輪：negotiate、dominate、wing、assistance、ultimately
- 第 52 輪：proof、smart、representation、dispute
- 第 53 輪：trace、gate
- 第 54 輪：mood、crack、era、sensitive
- 第 55 輪：welfare、cloud、pupil
- 第 56 輪：perceive、convert、truck、pace、devote
- 第 57 輪：guilty
- 第 58 輪：database、muscle、scare、ratio
- 第 59 輪：essay、withdraw、transform、wound
- 第 60 輪：transition
- 第 61 輪：pose、alcohol、festival
- 第 62 輪：web、entrance、god、portion、substance、independence、shadow
- 第 63 輪：infection、jacket、resort
- 第 64 輪：bloody、bend、cite
- 第 65 輪：burden
- 第 66 輪：apologize、grab、translate、formation、summary
- 第 67 輪：seal、specify、spin、infant、dig、mount、wrap、specialize
- 第 68 輪：surgery、shower、cigarette
- 第 69 輪：forecast、segment、lecture、compound
- 第 70 輪：rescue、cream、beneath、correspond
- 第 71 輪：divorce、survival、counter、permission
- 第 72 輪：burst
- 第 73 輪：motivate、laboratory、champion、dedicate、roughly、province、march、evaluation、compromise、salt、glance
- 第 74 輪：opera、contest、brush、format、govern、embrace、pump、publisher、celebration
- 第 75 輪：weigh、flash、assign、twist
- 第 76 輪：personnel、imagination、gear、click、ceremony、pile、mixture
- 第 77 輪：participation、clause、chamber、sake
- 第 78 輪：possession、democratic、bin、undergo
- 第 79 輪：inquiry、craft、damn、compose、jail
- 第 80 輪：shelter、cheese、trigger、flag、magic、rear、moon、presumably
- 第 81 輪：composition、sanction
- 第 82 輪：narrative、tissue、stair、hesitate、shine、motivation
- 第 83 輪：servant、excess、liability、extract、implementation、bias、differently、catalog、stamp、guideline、envelope、knife、luxury
- 第 84 輪：bite、printer、adventure、ocean、reflection、carpet
- 第 85 輪：hurry、logic、grammar、hint、hook、slope
- 第 86 輪：harbor、chase、storage、portrait、substitute、supplement
- 第 87 輪：shade、situate、leap、snap、probability、shore、comprise、stir
- 第 88 輪：slice、empire、qualification、suspend、functional、stain
- 第 89 輪：server、website、compute、fade、cough、hypothesis
- 第 90 輪：tournament、fragment、density、module、cheek、holder
- 第 91 輪：hello

### 沒把握的題目（第 51～91 輪）

沒有。所有題目最後的版本都由兩位測試者答對，沒有中等以上的疑慮。

收尾時最後改的兩題：第 52 輪 proof 的選項 punishment 換成 sympathy；第 59 輪 wound 換了三次選項都還有中等疑慮，所以改寫整題。

### SAY 新增的字

- extract（動詞）→ ickstract。直接唸會變成名詞音。只用 Windows 語音（Zira、David）的音素確認過。

### Commit 編號（第 51～91 輪）

- 8f8573e：check_round.py 和測試支援最後一輪只有 9 字，ROUNDS.md 加第 51～91 輪進度
- 713777a：新增第 51 輪 20 字（NGSL 2001–2020）
- cb2d1ec：新增第 52 輪 20 字（NGSL 2021–2040）
- 1599bc2：新增第 53 輪 20 字（NGSL 2041–2060）
- 1578a58：新增第 54 輪 20 字（NGSL 2061–2080）
- 5f1687a：新增第 55 輪 20 字（NGSL 2081–2100）
- 5bac2fc：新增第 56 輪 20 字（NGSL 2101–2120）
- c5aac12：新增第 57 輪 20 字（NGSL 2121–2140）
- d88acd0：新增第 58 輪 20 字（NGSL 2141–2160）
- d00dc8f：新增第 59 輪 20 字（NGSL 2161–2180）
- 3c3a462：新增第 60 輪 20 字（NGSL 2181–2200）
- 732a1cb：新增第 61 輪 20 字（NGSL 2201–2220）
- 2bab1f4：新增第 62 輪 20 字（NGSL 2221–2240）
- 249c04a：新增第 63 輪 20 字（NGSL 2241–2260）
- 37a7ae5：新增第 64 輪 20 字（NGSL 2261–2280）
- 4621a21：新增第 65 輪 20 字（NGSL 2281–2300）
- bd4f3e2：新增第 66 輪 20 字（NGSL 2301–2320）
- bcc2280：新增第 67 輪 20 字（NGSL 2321–2340）
- 46f7627：新增第 68 輪 20 字（NGSL 2341–2360）
- 9630647：新增第 69 輪 20 字（NGSL 2361–2380）
- 206db80：新增第 70 輪 20 字（NGSL 2381–2400）
- 8f4e54e：新增第 71 輪 20 字（NGSL 2401–2420）
- 48b9bc8：新增第 72 輪 20 字（NGSL 2421–2440）
- fb2a6b4：新增第 73 輪 20 字（NGSL 2441–2460）
- 9257990：新增第 74 輪 20 字（NGSL 2461–2480）
- 6c23c0b：新增第 75 輪 20 字（NGSL 2481–2500）
- 9c8090e：新增第 76 輪 20 字（NGSL 2501–2520）
- bb29245：新增第 77 輪 20 字（NGSL 2521–2540）
- 8cef09b：新增第 78 輪 20 字（NGSL 2541–2560）
- a92b81e：新增第 79 輪 20 字（NGSL 2561–2580）
- 05f025a：新增第 80 輪 20 字（NGSL 2581–2600）
- da1e158：新增第 81 輪 20 字（NGSL 2601–2620）
- 609dc84：新增第 82 輪 20 字（NGSL 2621–2640）
- c39f4f8：新增第 83 輪 20 字（NGSL 2641–2660）
- 0c1dffd：新增第 84 輪 20 字（NGSL 2661–2680）
- bc1fa16：新增第 85 輪 20 字（NGSL 2681–2700）
- 6105435：新增第 86 輪 20 字（NGSL 2701–2720）
- 562cf9a：新增第 87 輪 20 字（NGSL 2721–2740）
- 88a16dc：新增第 88 輪 20 字（NGSL 2741–2760）
- 480deaf：新增第 89 輪 20 字（NGSL 2761–2780）
- 4937dc4：新增第 90 輪 20 字（NGSL 2781–2800）
- 7383d4c：新增第 91 輪 9 字（NGSL 2801–2809）
- 85f0b66：第 51～91 輪：換掉太容易排除的錯誤選項
- f5b67f6：ROUNDS.md：第 51～91 輪收尾紀錄
- ebdd18f：ROUNDS.md：更正待重測的題目（lip 已用新句子測過）
- 7f2ce61：第 59 輪 wound：改寫題目並重新盲測

### 合併後的修正（分支 `fix-51-91`）

從 main（69afe04）開出，沒有推送，沒有動 main。

- 照指定內容改題目：continuous（light 換成 occasional）、hurry（改寫整題）、damn（詞性改成名詞、形容詞、感嘆詞，選項改標名詞）、fiction（true 換成 fact）、rid（hold 換成 afraid）、disorder（habit 換成 diary）、button（key 換成 window）。
- 刪掉罕用的中文：stomach、shore、cake、steel、skirt、nose 的動詞；grand、drag 的名詞；pig「貪吃的人」；rat「卑鄙小人」。用到這些意思的例句和搭配詞也換掉。pitch 的名詞順序改成「推銷說詞；音高；（英式）球場」。
- 檢查第 1～91 輪所有錯誤選項的詞性：用 `dict/` 比對、逐題看過，再請一位獨立的 `claude -p` 審查者檢查。除了上面指定的題目，另外修正 12 題：

| 題 | 單字 | 問題 | 修正 |
|---|---|---|---|
| 10-18 | nuclear | wind、coal 只有名詞、動詞，標成形容詞 | hydroelectric、coal-fired |
| 26-4 | relevant | childhood 是名詞，標成形容詞 | academic |
| 38-9 | east | facing 後面是副詞，選項標名詞 | 句尾改成 looking to the [east] |
| 54-17 | sensitive | attracted 是動詞的過去分詞，標成形容詞 | accustomed |
| 55-5 | secondary | nursery 是名詞；driving school 的 driving 是動名詞 | elementary、medical |
| 69-5 | ethnic | age 是名詞，標成形容詞 | political |
| 78-4 | wooden | stone、brick、metal 主要是名詞，標成形容詞 | concrete、fireproof、damp |
| 81-10 | regardless | because 是連接詞；short of 的 short 不是副詞用法 | instead、out |
| 81-13 | racial | age 是名詞，標成形容詞 | political |
| 84-2 | wherever | whoever 是代名詞，標成連接詞 | until |
| 88-20 | organic | stolen 是動詞的過去分詞，標成形容詞 | plastic |
| 90-16 | solar | glass、paper 主要是名詞，標成形容詞 | decorative、plastic |

- 盲測：改過題目或選項的 19 題，兩個獨立的 `claude -p` 測試者（不同模型、空資料夾、沒有工具）都全部答對，第二答案最多是弱疑慮，英文都自然，不用重測。
- `check_round.py`：91 個檔案都通過。`test_app.mjs`：全部通過，包含 60 天和 365 天模擬。

---

# 第 16～50 輪進度

分支 `rounds-16-50`。目標：修好第 5～15 輪的小問題，再把單字補到第 50 輪（NGSL 1301～2000）。沒有推送，沒有動 main。

## 進度

- [x] 1. 修第 5～15 輪
- [x] 2. 加強 `tools/check_round.py`，重查第 1～15 輪
- [x] 3. 第 16～50 輪（列在下表）
- [x] 4. 收尾：完整測試、檢查表（不 commit）、commit 編號

## 每輪的做法（中斷後照這個接續）

1. 照 `ngsl_1001_2809.csv` 取下一組 20 字，寫 `rounds/0NN.json`。
2. 兩個沒看過答案的子代理盲測：只給題目和四個選項（順序打亂），要主動找第二個說得通的答案。
3. 有強或中等疑慮的題目要改，改完找新的子代理重測。
4. 同字不同音：`pos` 第一個詞性要和發音按鈕唸的一樣，用 Windows 語音（Zira、David）輸出的音素確認；唸錯就在 `index.html` 的 `SAY` 加替代拼法。
5. `python tools/check_round.py` 通過後 commit，並更新這個檔案。

## 完成的輪次

| 輪 | 盲測後改過的題目 | 備註 |
|--:|---|---|
| 16 | flower（sweet juice 不自然，換句子和選項） |  |
| 17 | expand（relocate 也說得通）、lunch（dinner 改 supper） |  |
| 18 | code（key 改 voice）、conclude（doubted 改 promised） |  |
| 19 | soldier（volunteer 也說得通） |  |
| 20 | egg（almond 改 orange） | recall 的按鈕原本唸 /riː-/，加替代拼法 ricaul |
| 21 | 無 | decrease 名詞重音在前，按鈕唸名詞 |
| 22 | editor（printer、reader 有弱疑慮） | mouth 只列名詞 |
| 23 | remind（wakes 也說得通，改寫題目） |  |
| 24 | participate（join in 有弱疑慮，join 改 visit） | tear 名詞、動詞不同音，按鈕唸名詞 |
| 25 | industrial（historic 不合 an，改 isolated） | suspect 名詞、動詞重音不同，按鈕唸名詞，所以名詞排第一 |
| 26 | 無 |  |
| 27 | 無 |  |
| 28 | 無 | export、abuse 按鈕唸名詞；graduate 原本唸名詞的音，加替代拼法 gradueight |
| 29 | 無 |  |
| 30 | narrow（busy 有弱疑慮，改 quiet） | permit 名詞、動詞重音不同，按鈕唸名詞，所以名詞排第一 |
| 31 | import（made from imports 不自然，改寫題目） | import 按鈕唸名詞，所以名詞排第一；row 只教「排、划船」的音，說明另一個音 |
| 32 | 無 | stretch 題的 rest 被認為弱（站起來不是休息），保留 |
| 33 | mail（選項 hand 換成 mistake） | discount 按鈕唸名詞音，名詞排第一 |
| 34 | guard（camera 也有點通，改寫題目） |  |
| 35 | 無 |  |
| 36 | 無 | reject 按鈕原本唸名詞，SAY 加 rijject；protest 按鈕唸名詞，名詞排第一 |
| 37 | column（選項 diary 換成 headline） | implement 按鈕原本唸名詞，SAY 加 implimment |
| 38 | hat（選項 scarf 換成 watch）、remark（選項 gesture 換成 decision） | construct 按鈕原本唸名詞，SAY 加 constrruct |
| 39 | 無 |  |
| 40 | prior（選項 further 換成 annual）、communicate（選項 argue 換成 collide） |  |
| 41 | 無 |  |
| 42 | 無 |  |
| 43 | maximum（空格前的 a 和 average 不合，改寫題目）、elsewhere（選項 upstairs 換成 forward） |  |
| 44 | observation（英文不自然，改寫句子） |  |
| 45 | educational（annual 也通，改寫題目）、nearby（famous 也通，改寫題目） |  |
| 46 | breathe（選項 swim 換成 climb）、partly（選項 hardly 換成 rarely，題目補上紅燈） | excuse 按鈕唸名詞 /s/，名詞排第一 |
| 47 | 無 | update 按鈕唸名詞音，名詞排第一 |
| 48 | 無 |  |
| 49 | premise（選項 weekends 換成 envelopes） |  |
| 50 | 無 |  |

## 第 5～15 輪的修正

- additional、perfect、audience、struggle、initial 五題照指定內容修改，翻譯和解析同步更新。
- horse 改成 a racehorse；apparently 刪掉「顯然」。
- 補中文：negative（名詞：否定詞；缺點）、cheap（副詞：便宜地）、double（名詞：兩倍）、equal（名詞：同等的人）。
- 刪掉罕用詞性：quick 的副詞、scale 的動詞。
- 新規則另外查出第 1～4 輪三題，選項開頭發音和前面的 a 不合：copy 的 agreement 改成 refund、text 的 interview 改成 conversation、wonderful 的 awkward 改成 stressful。

## 完成後的修正

- 第 43 輪 sharp、第 26 輪 internal：照指定內容換掉題目，翻譯和解析同步更新。
- 第 25 輪 industrial：選項 isolated 換成 undeveloped。
- 刪掉罕用詞義和詞性：wake 的名詞、rank 的形容詞、till 的動詞、premise 的動詞。
- 盲測：子代理啟動時會自動帶到使用者的訊息，裡面有 sharp、internal、industrial 的答案，所以改用獨立的 `claude -p`（空資料夾、不給工具、只傳題目和選項）。兩個測試者都答對，第二答案最多是弱（sharp 的 clean、internal 的 public），英文都自然。
- 第 5～15 輪指定修改的 5 題（additional、perfect、audience、struggle、initial）第一次盲測也有同樣的洩漏，已請兩個看不到這 5 題答案的測試者重測，都答對，沒有中等以上的疑慮。第 16～50 輪當時的盲測沒有洩漏。

## 沒把握的題目


- 第 6 輪 perfect：passing 有弱疑慮，照指定內容保留。
- 第 29 輪 definition：spelling 也能查字典，靠前半句「不知道意思」排除。
- 第 32 輪 stretch：rest 有弱疑慮，但站起來不是讓腿休息，保留。
- 第 46 輪 breathe：sing 有很弱的疑慮（有些魚會發聲），和換氣的對比不通，保留。
- 第 46 輪 partly：entirely 有很弱的疑慮，題目已補上對方闖紅燈。
- 發音按鈕：只用 Windows 的 Zira、David 語音輸出的音素確認，沒有用耳朵聽，也沒有測其他瀏覽器或手機的語音。`SAY` 的替代拼法（ricaul、gradueight、rijject、implimment、constrruct）在別的語音可能唸得不同。

## 收尾檢查

- `check_round.py`：50 個檔案都通過；1000 字沒有重複，排名 1001～2000 連續。
- `test_app.mjs`：全部測試通過，包含 60 天和 365 天模擬。
- 第 22～50 輪有 13 個例句和自己的題目太像，已換掉（題目沒動，不用重測）。
- 檢查表：第 16～25、26～35、36～45、46～50 輪各一份，放在專案根目錄，沒有 commit。

## Commit 編號

最後更新這個檔案的 commit 不在表內，用 `git log` 查。

| commit | 內容 |
|---|---|
| d09d6fe | 修正第 1～15 輪：改寫 additional、initial 等題，補齊詞性的中文 |
| 2c0dfd7 | 加強 check_round.py：檢查 a／an、詞性的中文和重複的題目，建立 ROUNDS.md |
| 42d68e9 | 新增第 16 輪 20 字（NGSL 1301–1320） |
| 6466f84 | 新增第 17 輪 20 字（NGSL 1321–1340） |
| 27fb488 | 新增第 18 輪 20 字（NGSL 1341–1360） |
| 5d237fd | 新增第 19 輪 20 字（NGSL 1361–1380） |
| 607a795 | 新增第 20 輪 20 字（NGSL 1381–1400） |
| 279d0b5 | 新增第 21 輪 20 字（NGSL 1401–1420） |
| cf4cfc4 | 新增第 22 輪 20 字（NGSL 1421–1440） |
| 9861387 | 新增第 23 輪 20 字（NGSL 1441–1460） |
| 370ff07 | 新增第 24 輪 20 字（NGSL 1461–1480） |
| a229173 | 新增第 25 輪 20 字（NGSL 1481–1500） |
| 86ec112 | 新增第 26 輪 20 字（NGSL 1501–1520） |
| 0f4ee3f | 新增第 27 輪 20 字（NGSL 1521–1540） |
| 8ad736e | 新增第 28 輪 20 字（NGSL 1541–1560） |
| 0d82073 | 新增第 29 輪 20 字（NGSL 1561–1580） |
| 85eb98d | 新增第 30 輪 20 字（NGSL 1581–1600） |
| d411361 | 新增第 31 輪 20 字（NGSL 1601–1620） |
| 862442b | 新增第 32 輪 20 字（NGSL 1621–1640） |
| 4ee094b | 新增第 33 輪 20 字（NGSL 1641–1660） |
| 31c5c8b | 新增第 34 輪 20 字（NGSL 1661–1680） |
| 2385fe5 | 新增第 35 輪 20 字（NGSL 1681–1700） |
| 9d6af3a | 新增第 36 輪 20 字（NGSL 1701–1720） |
| 196e37f | 新增第 37 輪 20 字（NGSL 1721–1740） |
| 639d36d | 新增第 38 輪 20 字（NGSL 1741–1760） |
| c1e1635 | 新增第 39 輪 20 字（NGSL 1761–1780） |
| a942976 | 新增第 40 輪 20 字（NGSL 1781–1800） |
| 542092d | 新增第 41 輪 20 字（NGSL 1801–1820） |
| 05525e1 | 新增第 42 輪 20 字（NGSL 1821–1840） |
| 5b86b68 | 新增第 43 輪 20 字（NGSL 1841–1860） |
| f1f61d2 | 新增第 44 輪 20 字（NGSL 1861–1880） |
| 07d7023 | 新增第 45 輪 20 字（NGSL 1881–1900） |
| 9d16f62 | 新增第 46 輪 20 字（NGSL 1901–1920） |
| e3b4a86 | 新增第 47 輪 20 字（NGSL 1921–1940） |
| a8fad3d | 新增第 48 輪 20 字（NGSL 1941–1960） |
| a5a0c52 | 新增第 49 輪 20 字（NGSL 1961–1980） |
| 8cdb708 | 新增第 50 輪 20 字（NGSL 1981–2000） |
| 14770fd | 換掉 13 個和題目太像的例句（第 22～50 輪） |
| f2f6436 | ROUNDS.md：完成收尾，列出沒把握的題目和 commit 編號 |
| ab8a501 | 修正 sharp、internal、industrial 三題，刪掉 4 個罕用詞義 |
| 7802218 | ROUNDS.md：記錄 3 題修正、4 個詞義刪除和盲測限制 |
