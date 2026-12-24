import { AnimalDialog } from "./AnimalDialog";
import { AnimalIcon } from "./AnimalIcon";

export function ParentGuide() {
  return (
    <AnimalDialog title="亲子玩法" trigger={<><AnimalIcon name="book" /><span>亲子玩法</span></>}>
      <h3>认一认</h3>
      <p>点分类选一组动物，左右滑动大图翻卡。点“听名字”跟着念一念，再点大图听叫声或介绍。</p>
      <h3>找一找</h3>
      <p>听听题目，从九张图里点出这只动物。没听清就点“再听一次”。点错了可以继续找，找到了再点“下一题”。</p>
      <a href="/animals/credits.txt" target="_blank" rel="noreferrer">声音来源与授权</a>
    </AnimalDialog>
  );
}
