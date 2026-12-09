/* 生日档案个性化配置。全部为虚拟示例，请在送出前逐项替换。
 * 图片放在 assets/images 对应目录；路径相对于 index.html。
 * 纯前端生日小游戏，密码与照片验证不构成安全或隐私保护。
 */
window.BIRTHDAY_CONFIG = {
  // 基本资料：以下姓名、日期、年龄均为示例。
  girlfriendName: '小朋友',
  girlfriendNickname: '小朋友',
  myNickname: '你的男朋友',
  birthday: '2002-05-20', // YYYY-MM-DD
  age: 24,
  websiteTitle: '给小朋友的生日秘密档案',
  archiveNumber: 'BD-2026-0520',
  password: '0520', // 必须是字符串形式的四位数字，保留开头的 0。
  passwordHint: '这是一个对我们而言很特别的日子。',
  passwordErrors: ['差一点点，再想想那个特别的日子。', '档案管理员偷偷提示：试试四位生日数字。', '别急，惊喜会一直等你。再试一次吧。'],
  // 初始演示提示：私人内容替换完成后设为 false。
  demoMode: true,
  // false：刷新重新开始；true：只在当前浏览器本地保存闯关和开礼物状态。
  persistProgress: false,
  storageKey: 'birthday-archive-v1',
  // 仅供开发：true 时出现快速跳关工具；送出前务必保持 false。
  debug: false,
  heroImage: 'assets/images/memories/portrait.svg',
  // 问答：示例不声称是真实经历。请换成 3～5 道属于你们的题。
  // correctIndex 从 0 开始：0=A、1=B、2=C、3=D。每题仅计一次分。
  questions: [
    { question: '先来道热身题：今天谁是全宇宙的主角？', options: ['路过的小猫', '当然是寿星本人', '蛋糕上的蜡烛', '礼物盒里的惊喜'], correctIndex: 1, explanation: '正确答案当然是你。今天所有的偏爱，都有一个共同的收件人。' },
    { question: '如果快乐可以打包，最想给你装多少？', options: ['一小口，尝尝就好', '一整袋，刚刚够用', '装到溢出来，再多一点', '只在生日当天限量供应'], correctIndex: 2, explanation: '给你的快乐当然不设上限，也不只限今天。' },
    { question: '这份生日档案的礼物，应该交给谁？', options: ['拿着正确口令的你', '最先路过的人', '档案管理员自己', '一只会开锁的小猫'], correctIndex: 0, explanation: '档案里每一份心意，从一开始就写着你的名字。' }
  ],
  scoreComments: [
    { min: 100, title: '默契满分，偏爱也是。', text: '这位小朋友果然有备而来。下一关，请继续可爱！' },
    { min: 60, title: '记忆偶尔掉线，喜欢始终在线。', text: '小小失误不影响你是唯一收件人。礼物当然还是你的！' },
    { min: 0, title: '没关系，今天寿星说了算。', text: '记忆可以一起补，偏爱早就满分。继续收下这份惊喜吧。' }
  ],
  // 九宫格：id 必须唯一；isCorrect:true 代表要选中的女朋友照片。
  // 建议保留 9 张（3 张她 + 6 张动物）。本地 SVG 为明确标注的示例插画。
  captchaImages: [
    { id: 'cat-1', src: 'assets/images/captcha/cat-1.svg', alt: '橘猫示例插画', isCorrect: false },
    { id: 'girl-1', src: 'assets/images/captcha/girl-1.svg', alt: '女孩示例插画一', isCorrect: true },
    { id: 'cat-2', src: 'assets/images/captcha/cat-2.svg', alt: '灰猫示例插画', isCorrect: false },
    { id: 'cat-3', src: 'assets/images/captcha/cat-3.svg', alt: '白猫示例插画', isCorrect: false },
    { id: 'girl-2', src: 'assets/images/captcha/girl-2.svg', alt: '女孩示例插画二', isCorrect: true },
    { id: 'cat-4', src: 'assets/images/captcha/cat-4.svg', alt: '黑猫示例插画', isCorrect: false },
    { id: 'cat-5', src: 'assets/images/captcha/cat-5.svg', alt: '奶油猫示例插画', isCorrect: false },
    { id: 'girl-3', src: 'assets/images/captcha/girl-3.svg', alt: '女孩示例插画三', isCorrect: true },
    { id: 'cat-6', src: 'assets/images/captcha/cat-6.svg', alt: '棕猫示例插画', isCorrect: false }
  ],
  shuffleCaptcha: true,
  puzzle: {
    image: 'assets/images/puzzle/memory.svg',
    alt: '窗边和小猫一起看风景的女孩（示例插画）',
    // 内部 600×400 画布，目标位置随机生成于中部，不在最右侧。
    tolerance: 12 // 约为画布宽度的 2%，移动端仍可轻松完成。
  },
  holdDuration: 2000, // 长按毫秒数，默认两秒。
  // 可增删礼物，最后一封信由程序自动添加。
  gifts: [
    { id: 'gift-a', label: '神秘礼物 A', name: '把日常拍成喜欢的样子', image: 'assets/images/gifts/camera.svg', imageAlt: '复古相机示例插画', description: '一台记录日常的小相机。装下晴天、晚饭，以及所有想留住的普通瞬间。', reason: '愿你眼里每一个值得收藏的画面，都有地方好好保存。', voucherNumber: 'BD-GIFT-001', stamp: '专属偏爱', redeemText: '请凭此券向你的男朋友兑换礼品', note: '示例礼物 · 请替换为你实际准备的礼物' },
    { id: 'gift-b', label: '神秘礼物 B', name: '送你一小束永远的春天', image: 'assets/images/gifts/flowers.svg', imageAlt: '一束鲜花的示例插画', description: '一束为今天挑选的花。愿看到它的时候，你总能记起自己被认真惦记着。', reason: '因为可爱的你，值得生活里那些好看、柔软又没有理由的小美好。', voucherNumber: 'BD-GIFT-002', stamp: '生日限定', redeemText: '请凭此券向你的男朋友兑换礼品', note: '示例礼物 · 请替换为你实际准备的礼物' }
  ],
  voucherTitle: '专属生日礼物兑换券',
  letter: {
    title: '写给我最喜欢的小朋友',
    date: '2026.05.20',
    salutation: '亲爱的小朋友：',
    // 每个字符串是一段正文。以下仅为通用生日祝福示例，没有编造共同经历。
    paragraphs: [
      '生日快乐。想把一句简单的祝福，认真地送到你面前，所以准备了这份小小的秘密档案。希望当你打开它的时候，会忍不住笑一下。',
      '新的一岁，愿你有好好吃饭的胃口，有一夜好眠的安心，有去尝试新事物的勇气，也有做自己的自由。愿那些你期待的小事，都慢慢变成生活里的日常。',
      '你不需要一直勇敢、一直懂事，也不需要每一天都闪闪发光。开心的时候就尽情开心，累的时候就放心休息。今天的主角是你，以后的每一天，你也值得被认真对待。',
      '这里留给我们自己的故事。送出网站前，可以把这一段换成你想对她说的话：想感谢的陪伴、珍藏的片刻，以及下一岁想一起完成的愿望。',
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
