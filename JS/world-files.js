/* Story and dialogue links use persistent source IDs. A shop is not evidence of manufacture. */
window.WorldFiles=(()=>{
 const {groups,edges,projects,profiles}={
 "groups":{
  "orbital":{
   "name":[
    "轨道集团",
    "Orbital Group"
   ],
   "body":[
    "集团推出精致存储后，又把部分研究人员调往连续体的设施。",
    "After launching Refined Storage, Orbital transferred some researchers to ContinuumTech facilities."
   ],
   "books":[
    "新闻_1",
    "荒地| 废弃机库_1",
    "荒地| 废弃机库_7"
   ]
  },
  "redstone":{
   "name":[
    "红石研究部",
    "Redstone Division"
   ],
   "body":[
    "轨道集团旗下的研究部门，先攻克质能转化，随后参与外星结构分析。",
    "Orbital’s researchers worked on matter conversion before studying the alien structure."
   ],
   "books":[
    "荒地| 废弃机库_1",
    "荒地| 废弃机库_5",
    "荒地|c-07实验室 _5"
   ]
  },
  "continuum":{
   "name":[
    "连续体科技",
    "ContinuumTech"
   ],
   "body":[
    "从地下结构的研究竞标到深渊开采权，公司的收入与通往异界的通道紧密相连。",
    "From the first research bid to mining rights, the company built its business around access to the Abyss."
   ],
   "books":[
    "新闻_0",
    "新闻_2",
    "新闻_4",
    "荒地|c-07实验室 _8"
   ]
  },
  "clinic":{
   "name":[
    "医院与综合诊所",
    "Hospitals and clinics"
   ],
   "body":[
    "会议记录追踪血清的量产，诊所货单记录分发去向。两处留档来自不同设施。",
    "Hospital minutes document production. A separate clinic manifest tracks distribution."
   ],
   "books":[
    "郊区_21",
    "零售商业区_2",
    "零售商业区_3"
   ]
  },
  "military":{
   "name":[
    "C-X 联合军事中心",
    "C-X Military Center"
   ],
   "body":[
    "各国驻军在此协同作战。最后一份战报里，戴维森少校宣布中心已无法提供支援。",
    "An international garrison coordinated operations here. In the last transmission Major Davidson reported the loss of support and command."
   ],
   "books":[
    "荒地|c-07实验室 _10",
    "b23_airforcebase_transmission_1",
    "b23_airforcebase_transmission_5"
   ]
  },
  "police":{
   "name":[
    "警局与应急广播",
    "Police and emergency radio"
   ],
   "body":[
    "从派出所广播到警用无线电，幸存者靠断断续续的消息寻找避难处。",
    "Station broadcasts and scattered radio reports guided survivors toward shelter."
   ],
   "books":[
    "郊区_14",
    "郊区_15",
    "摩天办公区_0",
    "摩天办公区_4"
   ]
  },
  "casino":{
   "name":[
    "国王赌场",
    "King Casino"
   ],
   "body":[
    "老板约翰·马龙把免费存储写入竞选纲领。灾变后，他更关心如何重新打开金库。",
    "Owner John Maroon campaigned for free storage. After the outbreak his priority shifted to reopening the vault."
   ],
   "books":[
    "新闻_13"
   ]
  },
  "circle":{
   "name":[
    "环城集团",
    "Circle Group"
   ],
   "body":[
    "寰鼎环阁酒店的经营方。宣传册中三座塔楼之间的空中花园，是识别酒店的线索。",
    "The hotel brochure describes The Ring’s three towers and elevated garden."
   ],
   "books":[
    "郊区_8"
   ]
  },
  "tours":{
   "name":[
    "连续体旅行社",
    "C-Tours"
   ],
   "body":[
    "旅行社把进入深渊包装成了从周末游到长住的度假服务。",
    "C-Tours sold trips to the Abyss ranging from weekend escapes to longer stays."
   ],
   "books":[
    "郊区_10"
   ]
  },
  "mall":{
   "name":[
    "露台购物中心",
    "Shopping mall"
   ],
   "body":[
    "二期招商时，管理层还在招募新店主。撤离后，仍有人留在店里等家人。",
    "The second phase invited new tenants. After evacuation, a shopkeeper stayed behind to wait for family."
   ],
   "books":[
    "郊区_9"
   ]
  },
  "horizon":{
   "name":[
    "地平线研究团队",
    "Project HORIZON"
   ],
   "body":[
    "团队对不同维度进行宜居性、资源和生命威胁评估。兰德尔医生的日志则记录了下界材料研究。",
    "The team assessed habitability, resources and threats across dimensions. Dr. Randall kept notes on Nether materials."
   ],
   "books":[
    "零售商业区_4",
    "零售商业区_5",
    "荒地|c-07实验室 _1",
    "b23_earthcomplex_kane_log_1",
    "荒地|c-07实验室 _2",
    "荒地|c-07实验室 _3",
    "荒地|c-07实验室 _4"
   ]
  },
  "locals":{
   "name":[
    "民间幸存者",
    "Civilian survivors"
   ],
   "body":[
    "枪店、车间、安全屋和公寓里的幸存者各有打算，彼此没有已知的统一指挥。",
    "The shop, garage, safe house and apartments shelter independent survivors with different plans."
   ],
   "books":[]
  },
  "field":{
   "name":[
    "其他武装人员",
    "Other armed encounters"
   ],
   "body":[
    "按遭遇记录归类。携带相同武器不足以证明他们属于同一个组织。",
    "Grouped by encounter. Shared weapons do not establish a chain of command."
   ],
   "books":[]
  },
  "archive":{
   "name":[
    "旧版与待核实档案",
    "Legacy and unverified records"
   ],
   "body":[
    "旧版单位和未确认出场条件的模板单独列出，不计入现役组织。",
    "Legacy units and templates with unverified spawn conditions are listed separately."
   ],
   "books":[]
  }
 },
 "edges":[
  {
   "a":"orbital",
   "b":"redstone",
   "name":[
    "下属部门",
    "Division"
   ],
   "body":[
    "精致存储发布会由集团召开，技术由红石部主导。",
    "Orbital announced the system. Its Redstone Division led development."
   ],
   "books":[
    "新闻_1",
    "荒地| 废弃机库_1"
   ]
  },
  {
   "a":"redstone",
   "b":"continuum",
   "name":[
    "联合研究",
    "Joint research"
   ],
   "body":[
    "红石部先研究材料，再调人协助激活原门。首座短信中的收购传闻缺少正式公告。",
    "Redstone studied the material and sent staff to reactivate the gate. A takeover is mentioned only as hearsay."
   ],
   "books":[
    "摩天办公区_8",
    "荒地| 废弃机库_5",
    "荒地| 废弃机库_6",
    "荒地| 废弃机库_7",
    "荒地|c-07实验室 _5"
   ]
  },
  {
   "a":"continuum",
   "b":"clinic",
   "name":[
    "委托量产",
    "Production contract"
   ],
   "body":[
    "医院按连续体提供的大纲试制血清，院长质疑流程不完整。",
    "The hospital followed ContinuumTech’s outline. Its director questioned a missing step."
   ],
   "books":[
    "零售商业区_2",
    "零售商业区_3"
   ]
  },
  {
   "a":"continuum",
   "b":"military",
   "name":[
    "设施与驻军",
    "Facility and garrison"
   ],
   "body":[
    "连续体宣布中心投入运行，各国军队负责监测与武装管控。",
    "ContinuumTech announced the opening. National forces handled monitoring and security."
   ],
   "books":[
    "荒地|c-07实验室 _10",
    "荒地|c-07实验室 _11"
   ]
  },
  {
   "a":"continuum",
   "b":"tours",
   "name":[
    "技术应用",
    "Technology use"
   ],
   "body":[
    "旅行社利用传送技术经营深渊旅游。广告没有披露股权关系。",
    "C-Tours used the portal technology. Its advert does not establish ownership."
   ],
   "books":[
    "郊区_10"
   ]
  },
  {
   "a":"horizon",
   "b":"clinic",
   "name":[
    "研究人员",
    "Research staff"
   ],
   "body":[
    "兰德尔医生既记录了下界材料实验，也出席过院方讨论新血清的会议。",
    "Dr. Randall documented Nether material tests and attended the hospital meeting on serum production."
   ],
   "books":[
    "零售商业区_2",
    "零售商业区_4",
    "零售商业区_5"
   ]
  },
  {
   "a":"casino",
   "b":"redstone",
   "name":[
    "竞选主张",
    "Campaign pledge"
   ],
   "body":[
    "马龙借存储热潮承诺赠送无限磁盘和发电机，业内人士质疑可行性。",
    "Maroon promised infinite disks and generators. Industry experts disputed the proposal."
   ],
   "books":[
    "新闻_13"
   ]
  }
 ],
 "projects":[
  {
   "group":"redstone",
   "type":[
    "技术",
    "Technology"
   ],
   "name":[
    "精致存储",
    "Refined Storage"
   ],
   "body":[
    "将物质转化为能量储存，最早面向大宗货物储运。",
    "Matter-to-energy storage for bulk logistics."
   ],
   "books":[
    "新闻_1",
    "荒地| 废弃机库_1"
   ],
   "url":"#/world/tech"
  },
  {
   "group":"horizon",
   "type":[
    "勘测",
    "Survey"
   ],
   "name":[
    "D-00 至 D-04 报告",
    "D-00 to D-04 surveys"
   ],
   "body":[
    "虚空、深渊、下界、末地和仓室各有报告。初勘的威胁评级只代表当时的观测。",
    "The Void, Abyss, Nether, End and Chambers have separate reports. The ratings describe observations at survey time."
   ],
   "books":[
    "荒地|c-07实验室 _1",
    "b23_earthcomplex_kane_log_1",
    "荒地|c-07实验室 _2",
    "荒地|c-07实验室 _3",
    "荒地|c-07实验室 _4"
   ],
   "url":""
  },
  {
   "group":"orbital",
   "type":[
    "产品",
    "Product"
   ],
   "name":[
    "精致存储网络",
    "Refined Storage Network"
   ],
   "body":[
    "发布会上面向家庭推出的便携版本。",
    "A portable home edition unveiled at the press conference."
   ],
   "books":[
    "新闻_1"
   ],
   "url":"#/world/tech"
  },
  {
   "group":"redstone",
   "type":[
    "研究",
    "Research"
   ],
   "name":[
    "猎户座计划",
    "Project ORION"
   ],
   "body":[
    "分析门体材料。研究团队无法合成关键材料，首期计划随后终止。",
    "Analysis of the gate material stalled when the team could not synthesize it."
   ],
   "books":[
    "荒地| 废弃机库_6",
    "荒地|c-07实验室 _5",
    "荒地|c-07实验室 _7"
   ],
   "url":""
  },
  {
   "group":"continuum",
   "type":[
    "研究",
    "Research"
   ],
   "name":[
    "星枢计划",
    "Project NEXUS"
   ],
   "body":[
    "重新启动已发现的地下原门。奥尔托曾任研究主管。",
    "The project reactivated the original underground gate under Dr. Alto’s research leadership."
   ],
   "books":[
    "新闻_2",
    "荒地| 废弃机库_7",
    "荒地|c-07实验室 _8"
   ],
   "url":""
  },
  {
   "group":"continuum",
   "type":[
    "设施",
    "Facility"
   ],
   "name":[
    "人造传送门与次级门",
    "Artificial and secondary portals"
   ],
   "body":[
    "新闻记录原型测试，公司通告另行确认深渊 1–4 区次级门启用。",
    "The press reported prototype tests. A separate notice confirmed secondary gates in sectors 1–4."
   ],
   "books":[
    "新闻_5",
    "荒地|c-07实验室 _9"
   ],
   "url":""
  },
  {
   "group":"continuum",
   "type":[
    "业务",
    "Business"
   ],
   "name":[
    "深渊开采权",
    "Abyss mining rights"
   ],
   "body":[
    "各国与企业竞价争夺开采权，连续体的营收随之上涨。",
    "Countries and firms competed for access, driving up revenue."
   ],
   "books":[
    "新闻_3",
    "新闻_4"
   ],
   "url":""
  },
  {
   "group":"continuum",
   "type":[
    "药品",
    "Medicine"
   ],
   "name":[
    "圣水计划 · 肺花血清",
    "Project ELIXIR · Lung Bloom Serum"
   ],
   "body":[
    "货单列明 64 支，要求冷藏。不能据此认定它就是最终解药。",
    "The shipment lists 64 refrigerated doses. The manifest does not establish a final cure."
   ],
   "books":[
    "郊区_21"
   ],
   "url":""
  },
  {
   "group":"clinic",
   "type":[
    "工艺",
    "Process"
   ],
   "name":[
    "深渊病血清量产",
    "Serum production"
   ],
   "body":[
    "院方完成量产流程雏形，会议没有证实完整配方。",
    "The hospital drafted a process. The minutes do not confirm a complete formula."
   ],
   "books":[
    "零售商业区_2",
    "零售商业区_3"
   ],
   "url":""
  },
  {
   "group":"military",
   "type":[
    "行动",
    "Operation"
   ],
   "name":[
    "守门人行动",
    "Operation Gatekeeper"
   ],
   "body":[
    "杰克逊回忆了封门命令，行动记录保留了他与戴维森的通话。",
    "Jackson recalls the containment order. Field reports preserve his exchanges with Davidson."
   ],
   "books":[
    "b23_airforcebase_transmission_1",
    "b23_airforcebase_transmission_2",
    "b23_airforcebase_transmission_3",
    "b23_airforcebase_transmission_4",
    "b23_airforcebase_transmission_5"
   ],
   "url":""
  },
  {
   "group":"military",
   "type":[
    "军方项目",
    "Military research"
   ],
   "name":[
    "原型机 X",
    "Prototype X"
   ],
   "body":[
    "夜暮行动回收的未知飞行器后来接受武器化改装。制造者和部分地点被涂黑。",
    "An unknown aircraft recovered during the multinational operation was weaponized. Parts of its history are redacted."
   ],
   "books":[
    "b23_airforcebase_prototype_1",
    "b23_airforcebase_prototype_2",
    "b23_airforcebase_prototype_3",
    "b23_airforcebase_prototype_4",
    "b23_airforcebase_prototype_5"
   ],
   "url":""
  },
  {
   "group":"circle",
   "type":[
    "酒店",
    "Hotel"
   ],
   "name":[
    "寰鼎环阁酒店",
    "The Ring"
   ],
   "body":[
    "三栋楼、八十余间套房，环形花园高出地面 30 米。",
    "Three towers, over 80 suites and a circular garden 30 metres above ground."
   ],
   "books":[
    "郊区_8",
    "摩天酒店区_1"
   ],
   "url":""
  },
  {
   "group":"tours",
   "type":[
    "服务",
    "Service"
   ],
   "name":[
    "深渊之旅",
    "Abyss holidays"
   ],
   "body":[
    "宣传册提供周末至一个月的行程。",
    "The brochure offered stays up to a month."
   ],
   "books":[
    "郊区_10"
   ],
   "url":""
  },
  {
   "group":"police",
   "type":[
    "服务",
    "Service"
   ],
   "name":[
    "派出所广播",
    "Station broadcasts"
   ],
   "body":[
    "对照公开广播与内部无线电记录，追踪警力调动。",
    "Compare public broadcasts with internal dispatch traffic."
   ],
   "books":[
    "郊区_14",
    "郊区_15",
    "摩天办公区_0",
    "摩天办公区_1",
    "摩天办公区_2",
    "摩天办公区_3",
    "摩天办公区_4"
   ],
   "url":""
  },
  {
   "group":"casino",
   "type":[
    "设施",
    "Facility"
   ],
   "name":[
    "地下金库",
    "Underground vault"
   ],
   "body":[
    "位置线索藏在马龙最喜欢的唱片中。",
    "Maroon hid directions on his favourite records."
   ],
   "books":[],
   "url":"#/creatures/npc/npc_johnmaroon?line=maroon_2.2"
  },
  {
   "group":"mall",
   "type":[
    "商业",
    "Retail"
   ],
   "name":[
    "二期商铺",
    "Phase two"
   ],
   "body":[
    "管理层预计可容纳的商家数量增加两成。",
    "Management projected space for 20% more tenants."
   ],
   "books":[
    "郊区_9"
   ],
   "url":""
  },
  {
   "group":"continuum",
   "type":[
    "待核实",
    "Unresolved"
   ],
   "name":[
    "创始人与署名 C",
    "The founder and the initial C"
   ],
   "body":[
    "董事会信件仅署 C。员工未见过创始人，CEO 的秘密访客身份也没有公开。",
    "A letter is signed C. Staff had not met the founder and the CEO’s visitor is unnamed."
   ],
   "books":[
    "新闻_0",
    "摩天办公区_6",
    "摩天办公区_7",
    "荒地|c-07实验室 _0"
   ],
   "url":""
  }
 ],
 "profiles":{
  "npc_bandit":{
   "groups":[
    "field"
   ],
   "role":[
    "敌对遭遇",
    "Hostile encounter"
   ],
   "body":[
    "行动记录中携带格洛克 17，可凭手枪区分其他长枪武装人员。",
    "This encounter uses a Glock 17, distinguishing the bandit from rifle carriers."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_plunderer":{
   "groups":[
    "field"
   ],
   "role":[
    "敌对遭遇",
    "Hostile encounter"
   ],
   "body":[
    "装备记录列出多款 AK 系列步枪与 81 式，遇到的个体未必使用同一型号。",
    "Several AK variants and the Type 81 appear in the loadout pool."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_raider":{
   "groups":[
    "field"
   ],
   "role":[
    "敌对遭遇",
    "Hostile encounter"
   ],
   "body":[
    "记录武器为长管双管霰弹枪，暂无可追溯的雇主或个人履历。",
    "Carries a long double-barrel shotgun. No employer or personal history is documented."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_rogue":{
   "groups":[
    "field"
   ],
   "role":[
    "敌对遭遇",
    "Hostile encounter"
   ],
   "body":[
    "目前只确认敌对身份，档案没有注明固定枪械或所属帮派。",
    "Listed as hostile. No standard firearm or gang is recorded."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_soldier":{
   "groups":[
    "field"
   ],
   "role":[
    "可雇佣",
    "Mercenary"
   ],
   "body":[
    "可雇佣的独立士兵，配备 M4A1。杰克逊通过无线电派来的士兵另有档案。",
    "A hireable soldier with an M4A1. Jackson’s radio reinforcement has a separate record."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":"npc_jacksonsoldier"
  },
  "npc_blake":{
   "groups":[
    "locals"
   ],
   "role":[
    "首座技术员",
    "Technician at The First"
   ],
   "body":[
    "长期加班让他连日期都记不清。首座变成废墟后，他仍被尸群吵得无法入睡，答应从技术物资里替来访者找些东西。",
    "Months of overtime blurred his sense of time. Even after the office fell, the dead kept him awake. He offers to look through the remaining supplies."
   ],
   "lines":[
    "blake_1.2",
    "blake_1.4",
    "blake_1.5"
   ],
   "books":[
    "摩天办公区_6",
    "摩天办公区_7"
   ],
   "mentions":[
    [
     "redstone",
     "出售存储部件，雇主未明",
     "Sells storage parts, employer unknown"
    ]
   ],
   "related":null
  },
  "npc_charlie":{
   "groups":[
    "locals"
   ],
   "role":[
    "枪店老板",
    "Gun shop owner"
   ],
   "body":[
    "他提防的不只有感染者。强盗也想染指枪店，而准备进荒地的幸存者可以向他打听防毒面具和蓝图。",
    "He defends the shop against raiders as well as the infected. Travellers headed for the wasteland can ask him about gas masks and blueprints."
   ],
   "lines":[
    "chat_1.1",
    "charlie_5.4"
   ],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_dr.alto":{
   "groups":[
    "redstone",
    "continuum"
   ],
   "role":[
    "红石部旧职 → 星枢研究主管",
    "Redstone engineer → NEXUS research director"
   ],
   "body":[
    "他先参与精致存储，后来带队打开原门。安保失效后他辞去主管职务，仍与门另一侧的旧同事保持联络，直到信号中断。",
    "He worked on Refined Storage before his team opened the gate. After containment failed, he resigned but kept in touch with colleagues beyond the gate until their signal went silent."
   ],
   "lines":[
    "trade_1.1",
    "alto_1.3",
    "alto_1.6",
    "alto_1.10"
   ],
   "books":[
    "荒地| 废弃机库_7",
    "荒地| 废弃机库_8",
    "荒地|c-07实验室 _8",
    "荒地|c-07实验室 _17"
   ],
   "mentions":[],
   "related":"npc_dr.tyberghein"
  },
  "npc_dr.tyberghein":{
   "groups":[
    "clinic"
   ],
   "role":[
    "前科室主任",
    "Former department head"
   ],
   "body":[
    "医院倒下后他留在废墟中，拿仅剩的解药做测试。他从同事交出的机密文件中发现疑点，开始核验曾在网上流传的配方。",
    "He stayed in the ruined hospital to test his remaining cure. A colleague’s confidential files gave him reason to question the recipe circulating online."
   ],
   "lines":[
    "tyber_1.1",
    "tyber_2.2",
    "tyber_2.3"
   ],
   "books":[
    "零售商业区_2",
    "零售商业区_3"
   ],
   "mentions":[],
   "related":"npc_dr.alto"
  },
  "npc_emilycarter":{
   "groups":[
    "police"
   ],
   "role":[
    "派出所广播员",
    "Station broadcaster"
   ],
   "body":[
    "她守着只剩自己一人的警局。办公室幸存者失联后，她又听说一支连续体幸存者队伍在学校复现解药。学校的消息是转述。",
    "Alone at the station, she lost contact with an office team. A survivor later told her that ContinuumTech survivors might be recreating the cure at a school."
   ],
   "lines":[
    "emily_1.1",
    "emily_3.3",
    "emily_3.4"
   ],
   "books":[
    "郊区_14",
    "郊区_15"
   ],
   "mentions":[
    [
     "continuum",
     "转述研究队消息",
     "Research team report"
    ]
   ],
   "related":null
  },
  "npc_ford":{
   "groups":[
    "locals"
   ],
   "role":[
    "车间维修工",
    "Garage mechanic"
   ],
   "body":[
    "车间停业后，他把最后的希望押在一辆拼装车上。找齐零件意味着有机会离城，他仍盼着外面有人能送来解药。",
    "His workshop closed. A car assembled from spare parts offers a way out, and he still hopes someone outside the city can deliver the cure."
   ],
   "lines":[
    "ford_1.2",
    "ford_3.1",
    "ford_3.2"
   ],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_grampsbartley":{
   "groups":[
    "locals"
   ],
   "role":[
    "安全屋留守者",
    "Safe house resident"
   ],
   "body":[
    "一支寻找解药的队伍曾邀他同行，他因年迈留在屋里。来访者让他想起为了保护父母而死的孙子。",
    "He was too old to join a party searching for the cure. His visitor reminds him of his grandson, who died protecting his parents."
   ],
   "lines":[
    "gramps_3.2",
    "gramps_3.3"
   ],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_jackson":{
   "groups":[
    "military"
   ],
   "role":[
    "守门人行动参与者",
    "Gatekeeper veteran"
   ],
   "body":[
    "封门时他负责守住入口。原本要保护的人群忽然反扑，防线从内部瓦解。如今中央指挥部失联，他仍派侦察员追踪特殊感染体。",
    "He held the entrance during the shutdown. The people being protected turned on the troops. Cut off from command, he still sends scouts after special infected."
   ],
   "lines":[
    "jackson_1.3",
    "jackson_3.3",
    "chat_1.1",
    "jackson_1.5"
   ],
   "books":[
    "b23_airforcebase_transmission_1",
    "b23_airforcebase_transmission_5"
   ],
   "mentions":[],
   "related":"npc_jacksonsoldier"
  },
  "npc_johnmaroon":{
   "groups":[
    "casino"
   ],
   "role":[
    "赌场老板与总统候选人",
    "Casino owner and presidential hopeful"
   ],
   "body":[
    "灾前他承诺让每户都用上免费存储。灾后他把希望寄托在地下金库，通往金库的线索留在几张心爱的唱片上。",
    "He once promised free storage for every household. Now his hopes rest on the vault. A few favourite records hold the directions."
   ],
   "lines":[
    "maroon_2.2",
    "maroon_3.1",
    "maroon_3.4"
   ],
   "books":[
    "新闻_13"
   ],
   "mentions":[
    [
     "redstone",
     "竞选承诺",
     "Campaign pledge"
    ]
   ],
   "related":"npc_mr.chuck"
  },
  "npc_mr.chuck":{
   "groups":[
    "locals"
   ],
   "role":[
    "厨师与伐木工",
    "Cook and woodcutter"
   ],
   "body":[
    "他坚持随时备餐。从赌场来的西装客和来自商场、带着科学家的队伍都来过公寓。他记下了两拨人不同的来路。",
    "He keeps food ready. Suited visitors from the casino and a party with scientists from the mall passed through his apartment separately."
   ],
   "lines":[
    "chuck_1.3",
    "chuck_3.2",
    "chuck_3.3"
   ],
   "books":[],
   "mentions":[
    [
     "casino",
     "来访者",
     "Visitors"
    ],
    [
     "mall",
     "过路队伍",
     "Passing party"
    ]
   ],
   "related":"npc_johnmaroon"
  },
  "npc_piko":{
   "groups":[
    "mall"
   ],
   "role":[
    "店铺看守人",
    "Shopkeeper"
   ],
   "body":[
    "士兵要求撤离，她却听从父亲的嘱咐留下守店。父亲替军方做组件，手机失联后，她想用热传导发电机和网络接收器恢复联系。",
    "She stayed at her father’s shop despite evacuation orders. He made components for the military. When phones failed she asked for a thermoelectric generator and network receiver to reach him."
   ],
   "lines":[
    "piko_1.1",
    "piko_1.4",
    "piko_2.3"
   ],
   "books":[
    "郊区_9"
   ],
   "mentions":[
    [
     "military",
     "父亲供应组件",
     "Father supplied components"
    ]
   ],
   "related":null
  },
  "npc_ruunit":{
   "groups":[
    "archive"
   ],
   "role":[
    "旧版单位",
    "Legacy unit"
   ],
   "body":[
    "RU 单位来自旧版武装遭遇记录，不能据此还原本版驻军编制。",
    "The RU unit belongs to an older encounter list. It does not establish the current garrison structure."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_usunit":{
   "groups":[
    "archive"
   ],
   "role":[
    "旧版单位",
    "Legacy unit"
   ],
   "body":[
    "US 单位保留供旧存档核对，现有战报没有将其编入杰克逊的小队。",
    "The US unit is retained for old saves. The reports do not assign it to Jackson’s squad."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_pmcunit":{
   "groups":[
    "archive"
   ],
   "role":[
    "旧版单位",
    "Legacy unit"
   ],
   "body":[
    "PMC 是旧版模板标签，现有资料没有提供雇主名称。",
    "PMC is a legacy template label. Its employer is unknown."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  },
  "npc_jacksonsoldier":{
   "groups":[
    "military"
   ],
   "role":[
    "杰克逊的增援",
    "Jackson’s reinforcement"
   ],
   "body":[
    "用杰克逊商店提供的士兵无线电呼叫，增援出现在呼叫者所在位置。",
    "Use the soldier radio from Jackson’s shop to call a reinforcement to your position."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":"npc_jackson"
  },
  "npc_professor":{
   "groups":[
    "archive"
   ],
   "role":[
    "出场条件待核实",
    "Unconfirmed appearance"
   ],
   "body":[
    "目前只发现教授的角色模板。没有足够证据把他与剧情书中的研究主管视作同一人。",
    "Only a character template is confirmed. It does not identify the professor as the research director."
   ],
   "lines":[],
   "books":[],
   "mentions":[],
   "related":null
  }
 }
};
 const G=window.WZ_GUIDES,books=new Map(G.story.map(b=>[b.id,b]));
 const esc=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
 const lang=()=>window.WZPrefs.state.lang;
 const t=(z,e)=>lang()==='en'?esc(e||z):esc(z)+(lang()==='both'&&e&&z!==e?'<small lang="en">'+esc(e)+'</small>':'');
 const nav=(path,text,cls='')=>`<button type="button" class="wf-link ${cls}" data-go="${esc(path)}">${text}</button>`;
 const route=k=>'#/world/factions'+(k?'/'+k:'');
 const title=k=>t(...groups[k].name);
 const link=k=>nav(route(k),title(k)+' ↗');
 const npc=(id,tab='file')=>'#/creatures/npc/'+encodeURIComponent(id)+'?tab='+tab;
 const image=(src,cls='')=>src?`<img class="${cls}" src="${esc(src)}" decoding="async" loading="lazy" alt="">`:'';
 const wrap=(content,cls='')=>`<section class="wf ${cls}" data-no-translate>${content}</section>`;
 const bar=content=>'<div class="wf-links">'+content+'</div>';
 const refs=ids=>bar(ids.map(id=>{const x=books.get(id);return x?nav('#/world/story/'+encodeURIComponent(x.id),'▤ '+t(x.title,x.en||x.title),'wf-ref'):''}).join(''));
 const label=(z,e)=>'<h3>'+t(z,e)+'</h3>';
 const publisher={'幸存者':'locals','轨道集团':'orbital','红石研究公司':'redstone','连续体科技':'continuum','环城集团':'circle'};
 const tutorials=k=>window.WZBookIndex.rows.filter(x=>publisher[x.publisher]===k);
 const tutorialTitle=x=>window.WZText?.lookup(x.name)||window.WZText?.english(x.name)||x.name;
 function publisherLink(id){
   const k=publisher[window.WZBookIndex.rows.find(x=>x.id===id)?.publisher];
   return k?wrap(bar(nav(route(k),t('图鉴教程出品方','Guide publisher')+' · '+title(k)+' ↗'))):''
 }
 function manuals(k){
   const rows=tutorials(k);if(!rows.length)return '';
   return '<details class="wf-manual"><summary>'+t('图鉴教程','Guide tutorials')+' · '+rows.length+'</summary><p>'+t('按站内教程署名归类，不代表剧情确认了设备制造商。','Grouped by guide credit. The lore does not necessarily identify the manufacturer.')+'</p>'+
    bar(rows.map(x=>nav('#/machine/'+encodeURIComponent(x.id),image(window.WZBookIndex.thumbs[x.id],'wf-face')+'<span>'+t(x.name,tutorialTitle(x))+'</span>','wf-person')).join(''))+'</details>'
 }
 const area=k=>[...tutorials(k).flatMap(x=>[x.name,x.id,tutorialTitle(x)]),groups[k].name,groups[k].body,...projects.filter(x=>x.group===k).map(x=>x.name),...G.npcs.filter(n=>profiles[n.id]?.groups.includes(k)).map(n=>[n.name,n.en]),...edges.filter(x=>x.a===k||x.b===k).map(x=>[...x.name,...groups[x.a===k?x.b:x.a].name])].flat().join(' ');
 const matches=(k,q)=>!q||area(k).toLowerCase().includes(q.trim().toLowerCase());
 const keys=Object.keys(groups);
 const portrait=x=>image(x.portrait||x.thumb||x.image,'wf-face');
 function person(x){
   const p=profiles[x.id];
   return nav(npc(x.id),portrait(x)+'<span><b>'+t(x.name,x.en)+'</b><small>'+t(...p.role)+'</small></span>','wf-person')
 }
 function bio(n){
   const p=profiles[n.id];if(!p)return '';
   const data=window.WZ_PEOPLE?.[n.id];
   const lines=p.lines.map(key=>{
     const line=data?.dialogue[key];if(!line)return '';
     return nav(npc(n.id,'talk')+'&line='+encodeURIComponent(key),'▶ '+t(...line.say),'wf-quote')
   }).join('');
   const connections=p.mentions.map(([k,z,e])=>nav(route(k),t(z,e)+' · '+title(k)+' ↗')).join('');
   const trade=n.trade?.items||[];
   const related=G.npcs.find(x=>x.id===p.related);
   return wrap(label('个人背景','Background')+'<b>'+t(...p.role)+'</b><p>'+t(...p.body)+'</p>'+
    bar(p.groups.map(link).join('')+connections+(related?nav(npc(related.id),t(related.name,related.en)+' ↗'):'')+
      (trade.length?nav(npc(n.id,'trade'),t('查看交易','View shop')+' · '+trade.length):''))+
    (lines?'<details><summary>'+t('对话原文','Dialogue evidence')+' · '+p.lines.length+'</summary>'+lines+'</details>':'')+
    (p.books.length?refs(p.books):''),'wf-bio')
 }
 function related(id){
   const ids=keys.filter(k=>groups[k].books.includes(id)||projects.some(p=>p.group===k&&p.books.includes(id))||edges.some(r=>(r.a===k||r.b===k)&&r.books.includes(id)));
   const people=G.npcs.filter(x=>profiles[x.id]?.books.includes(id));
   return ids.length||people.length?wrap(label('关联档案','Linked files')+bar(ids.map(link).join('')+people.map(person).join(''))):''
 }
 function page(key,view,top){
   const k=Object.hasOwn(groups,key)?key:null;
   const name=k?groups[k].name:['世界势力','World factions'];
   top({back:k?route():'#/world',title:lang()==='en'?name[1]:name[0]});
   document.title=name[lang()==='en'?1:0]+' · 亡者世界';
   if(!k){
     view.innerHTML=wrap(`<div class="wf-head">${label('人物、组织与产品','People, organizations and products')}<input type="search" autocomplete="off" placeholder="${lang()==='en'?'Name, project or product':'搜人名、项目或产品'}" aria-label="${lang()==='en'?'Search files':'搜索档案'}"></div><div class="wf-grid"></div>`);
     const input=view.querySelector('input'),grid=view.querySelector('.wf-grid');
     const draw=()=>{grid.innerHTML=keys.filter(id=>matches(id,input.value)).map(id=>{
       const d=groups[id],pics=G.npcs.filter(x=>profiles[x.id]?.groups.includes(id));
       const entries=projects.filter(x=>x.group===id);
       const source=books.get(d.books[0]);
       return nav(route(id),image(source?.image||pics[0]?.image||G.meta.banners.npcs,'wf-cover')+
          '<b>'+title(id)+'</b><span>'+t(...d.body)+'</span><div class="wf-foot">'+pics.slice(0,4).map(portrait).join('')+
          (entries.length?t(...entries[0].name):'')+' ↗</div>','wf-card')
     }).join('')||'<p>'+t('没有匹配的档案','No matches')+'</p>'};
     input.oninput=draw;draw();return
   }
   const d=groups[k],members=G.npcs.filter(x=>profiles[x.id]?.groups.includes(k));
   const mentioned=G.npcs.filter(x=>profiles[x.id]?.mentions.some(a=>a[0]===k));
   const lines=edges.filter(x=>x.a===k||x.b===k);
   const items=projects.filter(x=>x.group===k);
   const entry=x=>'<article><strong>'+t(...x.type)+'</strong><h4>'+t(...x.name)+'</h4><p>'+t(...x.body)+'</p>'+refs(x.books)+(x.url?nav(x.url,x.url.includes('npc')?t('查看对话','Open dialogue'):t('进入科技教程','Technology tutorials')):'')+'</article>';
   const relation=x=>'<article><div class="wf-line">'+link(x.a)+'<strong>'+t(...x.name)+' →</strong>'+link(x.b)+'</div><p>'+t(...x.body)+'</p>'+refs(x.books)+'</article>';
   view.innerHTML=wrap('<header>'+label(...d.name)+'<p>'+t(...d.body)+'</p>'+refs(d.books)+'</header>'+
     (members.length?label('相关人物','People')+bar(members.map(person).join('')):'')+
     (mentioned.length?label('人物提及与线索','Witnesses and leads')+bar(mentioned.map(person).join('')):'')+
     (items.length?label('产品、业务与项目','Products, services and projects')+'<div class="wf-grid">'+items.map(entry).join('')+'</div>':'')+
     manuals(k)+
     (lines.length?label('组织关系','Connections')+'<div class="wf-grid">'+lines.map(relation).join('')+'</div>':'')+
     bar(nav(route(),t('全部档案','All files'))+nav('#/creatures/npcs',t('人物图鉴','NPC directory'))))
 }
 function lookup(id,q){const p=profiles[id];return !!p&&[...p.role,...p.body,...p.groups.flatMap(k=>groups[k].name),...p.mentions.flatMap(a=>groups[a[0]].name)].join(' ').toLowerCase().includes(q.toLowerCase())}
 function search(q,add){if(q.trim())for(const id of keys)if(matches(id,q))add(groups[id].name[lang()==='en'?1:0],route(id))}
 return {bio,related,page,lookup,search,publisherLink}
})();
