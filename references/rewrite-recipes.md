# 改写配方（before / after）

照抄结构，替换成自己的内容。每条给出改了哪个值、依据哪条规则。

## 1. 三张等大卡片 → 一主两辅

依据：anti-slop-web #1、layout-rhythm「层级手段」

```css
/* before */
.grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 24px; }

/* after：主信息占 7 列，证据占 5 列，移动端堆叠 */
.grid {
  display: grid;
  grid-template-columns: minmax(0, 7fr) minmax(0, 5fr);
  gap: 24px;
}
@media (max-width: 768px) {
  .grid { grid-template-columns: 1fr; gap: 16px; }
}
```

## 2. 字号乱 → 阶梯

依据：typography-system「1.25 阶梯」

```css
/* before：13/15/17/19 手拼 */
h1 { font-size: 19px; }
h2 { font-size: 17px; }
p  { font-size: 15px; line-height: 1.5; }

/* after */
:root {
  --fs-1: 14px; /* 辅助 */
  --fs-2: 16px; /* 正文 */
  --fs-3: 20px; /* 小标题 */
  --fs-4: 25px; /* 段落标题 */
  --fs-5: 31px; /* 页面标题 */
}
h1 { font-size: var(--fs-5); line-height: 1.2; font-weight: 700; letter-spacing: 0; }
h2 { font-size: var(--fs-4); line-height: 1.3; font-weight: 600; }
p  { font-size: var(--fs-2); line-height: 1.65; }
.num { font-variant-numeric: tabular-nums; }
```

## 3. 紫渐变背景 → 中性底 + 单强调

依据：anti-slop-web #8/#15/#20、color-system

```css
/* before */
.hero {
  background: radial-gradient(circle at 30% 20%, #a78bfa, #4c1d95 70%);
  color: #fff;
}
.btn { background: linear-gradient(90deg,#8b5cf6,#ec4899); }

/* after */
:root {
  --bg: #F7F8FA;
  --surface: #FFFFFF;
  --ink: #1A1A1A;
  --muted: #595959;
  --line: #E5E7EB;
  --accent: #1F6F5C;      /* 唯一强调色 */
  --accent-ink: #14603A;
}
.hero { background: var(--bg); color: var(--ink); padding: 64px 24px; }
.hero p { color: var(--muted); max-width: 62ch; }
.btn {
  background: var(--accent);
  color: #fff;
  border-radius: 10px;
  min-height: 44px;
  padding: 0 20px;
  transition: transform 140ms ease-out, box-shadow 140ms ease-out;
}
.btn:hover { transform: translateY(-1px); box-shadow: 0 6px 16px rgba(0,0,0,.12); }
.btn:focus-visible { outline: 2px solid var(--accent); outline-offset: 2px; }
```

## 4. Tailwind 版：同一张卡片

```html
<!-- before：圆角过大 + 边框阴影双叠 + 灰字对比不足 -->
<div class="rounded-3xl border shadow-2xl p-3">
  <h3 class="text-sm font-bold text-gray-300">标题</h3>
</div>

<!-- after -->
<div class="rounded-2xl bg-white p-6 shadow-[0_1px_2px_rgba(0,0,0,.04),0_8px_24px_rgba(0,0,0,.06)]">
  <h3 class="text-[20px] leading-[1.3] font-semibold text-[#1A1A1A]">标题</h3>
  <p class="mt-2 text-[16px] leading-[1.65] text-[#595959]">一行结论。</p>
  <button class="mt-4 h-11 rounded-[10px] bg-[#1F6F5C] px-5 text-[15px] font-medium text-white active:scale-[.99]">
    查看详情
  </button>
</div>
```

## 5. 移动列表行 → 可点、可读

依据：anti-slop-mobile #6/#7/#11

```css
/* before */
.row { height: 40px; font-size: 13px; }
.row:active { }

/* after */
.row {
  display: flex; align-items: center; gap: 12px;
  min-height: 64px; padding: 12px 16px;
  font-size: 16px; color: #1A1A1A;
  -webkit-tap-highlight-color: transparent;
  transition: background-color 120ms;
}
.row:active { background: #F0F1F3; }
.row .meta { font-size: 13px; color: #595959; }
.row .chev { margin-left: auto; color: #9AA0A6; }
```

## 6. 空状态 + 骨架屏

依据：states-and-flows「必做七态」

```html
<section class="empty">
  <svg aria-hidden="true" width="48" height="48"><!-- 线性图标 --></svg>
  <h3>还没有项目</h3>
  <p>创建一个项目后，这里会显示进度和负责人。</p>
  <button class="btn">创建第一个项目</button>
</section>

<div class="skeleton" aria-busy="true" aria-live="polite">
  <div class="sk-row"></div><div class="sk-row"></div><div class="sk-row"></div>
</div>
```

```css
.sk-row {
  height: 64px; border-radius: 8px;
  background: linear-gradient(90deg,#EEF0F2,#F6F7F8,#EEF0F2);
  background-size: 200% 100%;
  animation: sk 1.2s linear infinite;
}
@keyframes sk { to { background-position: -200% 0; } }
@media (prefers-reduced-motion: reduce) { .sk-row { animation: none; } }
```

## 7. SwiftUI：主按钮与列表行

```swift
// before：44pt 不到、行高与字号随意
Button("确定") { save() }

// after
Button {
    save()
} label: {
    Text("保存并发布")
        .font(.system(size: 16, weight: .semibold))
        .frame(maxWidth: .infinity, minHeight: 48)
}
.buttonStyle(.plain)
.foregroundStyle(.white)
.background(Color(red: 0.12, green: 0.44, blue: 0.36), in: RoundedRectangle(cornerRadius: 12))
.contentShape(Rectangle())
.accessibilityLabel("保存并发布")

// 列表行
HStack(spacing: 12) {
    VStack(alignment: .leading, spacing: 4) {
        Text(item.title).font(.system(size: 16, weight: .medium))
        Text(item.subtitle).font(.system(size: 13)).foregroundStyle(.secondary)
    }
    Spacer()
    Image(systemName: "chevron.right").font(.system(size: 13, weight: .semibold))
        .foregroundStyle(.tertiary)
}
.padding(.vertical, 12)
.padding(.horizontal, 16)
.frame(minHeight: 64)
.contentShape(Rectangle())
.listRowInsets(EdgeInsets())
```

## 8. Compose：卡片与触控

```kotlin
// before：点击区不足、字号硬编码、无 ripple
Card(modifier = Modifier.fillMaxWidth()) { Text("标题", fontSize = 12.sp) }

// after
Card(
  shape = RoundedCornerShape(16.dp),
  colors = CardDefaults.cardColors(containerColor = MaterialTheme.colorScheme.surface),
  elevation = CardDefaults.cardElevation(defaultElevation = 1.dp),
  modifier = Modifier.fillMaxWidth().clickable { onClick() }
) {
  Column(Modifier.padding(20.dp)) {
    Text("标题", style = MaterialTheme.typography.titleMedium)   // 20sp/600
    Spacer(Modifier.height(8.dp))
    Text("一行结论。", style = MaterialTheme.typography.bodyMedium) // 14–16sp
    Spacer(Modifier.height(16.dp))
    Button(
      onClick = { onAction() },
      modifier = Modifier.fillMaxWidth().heightIn(min = 48.dp)
    ) { Text("查看详情") }
  }
}
```

## 改写记录模板

```
#3 主按钮
改：高度 40→48px，圆角 24→12px，增加 focus-visible
依据：anti-slop-mobile #6、anti-slop-web #14
预期：触控命中率提升；键盘可用
复验：脚本触控项归零；Tab 可见焦点环
```
