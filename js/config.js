/* 生日档案个性化配置。礼物 A 为现场钥匙揭晓，礼物 B 可继续替换。
 * 图片放在 assets/images 对应目录；路径相对于 index.html。
 * 纯前端生日小游戏，密码与照片验证不构成安全或隐私保护。
 */
window.BIRTHDAY_CONFIG = {
  // 基本资料：birthday 是本次庆生日期，age 可独立填写。
  girlfriendName: '玮珈',
  girlfriendNickname: '玮珈',
  myNickname: '你的男朋友',
  birthday: '2026-12-24', // 本次生日日期，YYYY-MM-DD。
  age: 21, // 2005 年出生，2026 年生日满 21 岁。
  websiteTitle: '给玮珈的生日秘密档案',
  archiveNumber: 'BD-2026-1224',
  password: '0103', // 必须是字符串形式的四位数字，保留开头的 0。
  passwordHint: '这是一个对我们而言很特别的日子。',
  passwordErrors: ['差一点点，再想想那个特别的日子。', '档案管理员偷偷提示：试试四位生日数字。', '别急，惊喜会一直等你。再试一次吧。'],
  // false：刷新重新开始；true：只在当前浏览器本地保存闯关和开礼物状态。
  persistProgress: false,
  storageKey: 'birthday-archive-v1',
  // 仅供开发：true 时出现快速跳关工具；送出前务必保持 false。
  debug: false,
  heroImage: 'assets/images/memories/hero.jpg',
  heroImageAlt: '用于生日档案首页的合照',
  // 问答：以下题目与正确答案由用户提供，可继续编辑。
  // correctIndex 从 0 开始：0=A、1=B、2=C、3=D。每题仅计一次分。
  questions: [
    { question: '我们表明心意是什么日子？', options: ['11月2日', '12月13日', '1月3日', '12月15日'], correctIndex: 1, explanation: '12月13日，是我们表明心意的日子。' },
    { question: '我们第一次单独见面是什么理由？', options: ['学习部活动', '运动会观众', '爬山搭子', '去教室自习'], correctIndex: 2, explanation: '正确答案是「爬山搭子」。' },
    { question: '我最喜欢亲你哪里？', options: ['脸', '嘴', '胸', '手'], correctIndex: 1, explanation: '正确答案是嘴。' }
  ],
  scoreComments: [
    { min: 100, title: '默契满分，偏爱也是。', text: '玮珈果然有备而来。下一关，请继续可爱！' },
    { min: 60, title: '记忆偶尔掉线，喜欢始终在线。', text: '小小失误不影响你是唯一收件人。礼物当然还是你的！' },
    { min: 0, title: '没关系，今天寿星说了算。', text: '记忆可以一起补，偏爱早就满分。继续收下这份惊喜吧。' }
  ],
  // 九宫格：id 必须唯一；isCorrect:true 代表要选中的女朋友照片。
  // 保留 9 张：3 张用户提供的人像照片 + 6 张本地猫咪照片。照片来源见 assets/photo-sources.md。
  captchaImages: [
    { id: 'cat-1', src: 'assets/images/captcha/cat-1.jpg', alt: '黑白猫看着镜头的照片', isCorrect: false },
    { id: 'girl-1', src: 'assets/images/captcha/girl-1.jpg', alt: '玮珈的人像照片一', isCorrect: true },
    { id: 'cat-2', src: 'assets/images/captcha/cat-2.jpg', alt: '绿眼睛虎斑猫的照片', isCorrect: false },
    { id: 'cat-3', src: 'assets/images/captcha/cat-3.jpg', alt: '户外小猫看向镜头的照片', isCorrect: false },
    { id: 'girl-2', src: 'assets/images/captcha/girl-2.jpg', alt: '玮珈的人像照片二', isCorrect: true },
    { id: 'cat-4', src: 'assets/images/captcha/cat-4.jpg', alt: '坐在地面上的黑猫照片', isCorrect: false },
    { id: 'cat-5', src: 'assets/images/captcha/cat-5.jpg', alt: '好奇探头的小猫照片', isCorrect: false },
    { id: 'girl-3', src: 'assets/images/captcha/girl-3.jpg', alt: '玮珈的人像照片三', isCorrect: true },
    { id: 'cat-6', src: 'assets/images/captcha/cat-6.jpg', alt: '室内绿眼睛孟加拉猫照片', isCorrect: false }
  ],
  shuffleCaptcha: true,
  puzzle: {
    image: 'assets/images/puzzle/memory.jpg',
    alt: '用于生日拼图的合照',
    // 内部 600×400 画布，目标位置随机生成于中部，不在最右侧。
    tolerance: 12 // 约为画布宽度的 2%，移动端仍可轻松完成。
  },
  holdDuration: 2000, // 长按毫秒数，默认两秒。
  // 可增删礼物，最后一封信由程序自动添加。
  gifts: [
    {
      id: 'gift-a', label: '神秘礼物 A',
      voucherTitle: '专属生日惊喜领取券',
      name: '这份礼物，会回应你。',
      image: 'assets/images/gifts/key-envelope.svg',
      imageAlt: '纸袋里露出一把钥匙的插画',
      description: '向我伸出手，接过为你准备的那把钥匙。\n按一下，听听是谁在回应你。',
      reason: '想把对你的喜欢，放进以后每天都用得上的日常里。',
      voucherNumber: 'BD-GIFT-001', stamp: '寿星专属 · 现场领取',
      redeemText: '领取方式：先抬头，看着我。',
      // 第二步：她听到现场车响后手动点击确认，才会显示以下内容。
      // 后续实车照片只需替换 reveal.image，第一步钥匙图片保持不变。
      reveal: {
        buttonText: '我听见啦，揭晓礼物',
        voucherTitle: '专属生日礼物兑换券',
        name: '送你一辆新车，陪你继续出发。',
        image: 'assets/images/gifts/electric-scooter.svg',
        imageAlt: '一辆奶油白电动车的插画',
        redeemText: '送给今天的寿星，也送给以后每一天的你。',
        description: '你的车已经很旧了，这件事我一直记着。\n\n想让你以后每一次出门，都轻松一点。新的一岁，希望你骑着喜欢的车，去想去的地方。',
        reasonTitle: '给以后的每一天',
        reason: '愿你每一次出发都开心，每一次回家都平安。',
        stamp: '玮珈专属 · 已送达'
      }
    },
    { id: 'gift-b', label: '神秘礼物 B', name: '送你一小束永远的春天', image: 'assets/images/gifts/flowers.svg', imageAlt: '一束鲜花的插画', description: '一束为今天挑选的花。愿看到它的时候，你总能记起自己被认真惦记着。', reason: '因为可爱的你，值得生活里那些好看、柔软又没有理由的小美好。', voucherNumber: 'BD-GIFT-002', stamp: '生日限定', redeemText: '请凭此券向你的男朋友兑换礼品' }
  ],
  voucherTitle: '专属生日礼物兑换券',
  letter: {
    title: '写给我最喜欢的小宝宝',
    date: '2026.12.24',
    salutation: '亲爱的小宝宝：',
    // 每个字符串是一段正文。以下为已填写的生日信。
    paragraphs: [
      '生日快乐！我的小宝宝！想把一句简单的祝福，认真地送到你面前，所以准备了这份小小的秘密档案。希望当你打开它的时候，会忍不住笑一下。',
      '新的一岁，愿你有好好吃饭的胃口，有一夜好梦的安心，有去尝试新事物的勇气，也有做自己的自由。愿那些你期待的小事，都慢慢变成生活里的日常。',
      '你不需要一直勇敢、一直懂事，也不需要每一天都闪闪发光。开心的时候就尽情开心，累的时候就放心休息。',
      '宝宝，我不会说没有绝对把握的事情，但我会说，我想永远永远和你在一起！宝宝我爱你，现在爱你，将来爱你，永远爱你。mua~',
      '愿这份小小的心意，能给你的新一岁添上一点温暖。生日快乐，愿你的世界始终有光，也始终有爱。'
    ],
    signature: '一直偏爱你的男朋友',
    finalWish: '新的一岁，请继续自由、快乐、被爱。',
    photo: '', // 可选合照路径，如 assets/images/memories/us.jpg；留空不显示。
    photoAlt: '我们的合照'
  },
  // 可选背景音乐。空字符串不显示音乐开关；请使用自己有权使用的音频。
  music: { src: '', volume: 0.35 }
};
