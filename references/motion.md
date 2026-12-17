# 动效

## 一、原则

1. 动效解释因果，不表演。元素从哪来、去哪、为什么变，用动效说清。
2. 一屏只设计一个主动效；其余过渡 ≤200ms。
3. 默认状态就应该是"终点状态"，动效只负责过渡进来，不做无限循环。
4. 尊重 `prefers-reduced-motion`，直接给静态结果。

## 二、时长

| 场景 | 时长 |
|---|---|
| 按钮/悬停反馈 | 120–160ms |
| 下拉/展开 | 180–240ms |
| 页面切换 | 240–320ms |
| 弹层/抽屉 | 240–300ms |
| 骨架屏→内容 | 150–200ms 淡入 |
| 列表项错峰入场 | 每项 +30ms，总数 ≤8 项 |

超过 400ms 的动效会让人觉得卡。

## 三、曲线

- 进入：ease-out（cubic-bezier(0.16, 1, 0.3, 1)）
- 退出：ease-in（cubic-bezier(0.7, 0, 0.84, 0)）
- 位移/尺寸：ease-in-out
- 弹性：只在物理上真会弹的元素用（拖拽回弹），spring(stiffness 300, damping 30 一类）
- 不要全站统一用 linear。

## 四、能动的属性

优先：transform、opacity（合成层，60fps 稳）
可用：filter、clip-path、mask（需测试低端机）
避免：top/left/width/height/margin（触发重排）

## 五、性能红线

- 单次动效元素 ≤20 个
- 不用 JS 逐帧改样式（用 CSS/WAAPI）
- 大面积 blur/backdrop-filter 动效在移动端禁用
- 滚动监听做视差必须 passive + rAF 节流

## 六、移动端差异

- iOS：默认减速曲线，手势跟随 1:1，松手惯性。
- Android：Material 3 使用 emphasized 曲线与容器变换（container transform）。
- 小程序：能力受限，优先 CSS transition，避免长列表动画。

## 七、降级

```css
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    transition-duration: 0.01ms !important;
  }
}
```

降级后信息不能丢：原本靠动效揭示的内容必须直接可见。

## 八、检查清单

- [ ] 全站主动效 ≤3 种
- [ ] 无无限循环装饰动画
- [ ] 只动 transform/opacity 为主
- [ ] 有 reduced-motion 降级
- [ ] 低端机（4 年前安卓）实测不掉帧
- [ ] 动效不阻塞交互（可点击）
