/** A theme's token tree, built once per theme: the motion scenes and the components' pictures read the same one. */
import { buildTree, type Theme, type TreeNode } from '@prism3/engine';

const trees = new WeakMap<Theme, TreeNode>();
export const treeOf = (t: Theme): TreeNode => {
  let tree = trees.get(t);
  if (!tree) { tree = buildTree(t).tree; trees.set(t, tree); }
  return tree;
};
