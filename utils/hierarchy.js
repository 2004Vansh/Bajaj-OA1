function processHierarchy(data) {
  const invalid_entries = [];
  const duplicate_edges = [];

  const relationships = {};
  const parentOf = {};
  const incomingCount = {};
  const allNodes = new Set();

  const seenEdges = new Set();
  const duplicateSet = new Set();

  const validPattern = /^[A-Z]->[A-Z]$/;

  // Step 1: Parse Input
  for (const rawEntry of data) {
    const entry = rawEntry.trim();

    if (!validPattern.test(entry)) {
      invalid_entries.push(rawEntry);
      continue;
    }

    const [parent, child] = entry.split("->");

    if (parent === child) {
      invalid_entries.push(rawEntry);
      continue;
    }

    if (seenEdges.has(entry)) {
      if (!duplicateSet.has(entry)) {
        duplicate_edges.push(entry);
        duplicateSet.add(entry);
      }
      continue;
    }

    seenEdges.add(entry);

    // First parent wins
    if (parentOf[child]) {
      continue;
    }

    parentOf[child] = parent;

    if (!relationships[parent]) relationships[parent] = [];
    if (!relationships[child]) relationships[child] = [];

    relationships[parent].push(child);

    incomingCount[child] = (incomingCount[child] || 0) + 1;
    incomingCount[parent] = incomingCount[parent] || 0;

    allNodes.add(parent);
    allNodes.add(child);
  }

  function buildTree(node) {
    const result = {};

    for (const child of relationships[node] || []) {
      result[child] = buildTree(child);
    }

    return result;
  }

  function getDepth(node) {
    const children = relationships[node] || [];

    if (children.length === 0) {
      return 1;
    }

    let maxDepth = 0;

    for (const child of children) {
      maxDepth = Math.max(maxDepth, getDepth(child));
    }

    return maxDepth + 1;
  }

  function hasCycle(startNode) {
    const visiting = new Set();
    const visited = new Set();

    function dfs(node) {
      if (visiting.has(node)) return true;
      if (visited.has(node)) return false;

      visiting.add(node);

      for (const child of relationships[node] || []) {
        if (dfs(child)) return true;
      }

      visiting.delete(node);
      visited.add(node);

      return false;
    }

    return dfs(startNode);
  }

  function getComponent(startNode) {
    const componentNodes = [];
    const visited = new Set();
    const stack = [startNode];

    while (stack.length) {
      const current = stack.pop();

      if (visited.has(current)) continue;

      visited.add(current);
      componentNodes.push(current);

      for (const child of relationships[current] || []) {
        stack.push(child);
      }

      for (const parent in relationships) {
        if (relationships[parent].includes(current)) {
          stack.push(parent);
        }
      }
    }

    return componentNodes;
  }

  const hierarchies = [];
  const processedNodes = new Set();

  let total_trees = 0;
  let total_cycles = 0;

  let largest_tree_root = "";
  let largestDepth = -1;

  // Step 2: Find Roots
  const roots = [];

  for (const node of allNodes) {
    if ((incomingCount[node] || 0) === 0) {
      roots.push(node);
    }
  }

  roots.sort();

  // Step 3: Process Trees
  for (const root of roots) {
    if (processedNodes.has(root)) continue;

    const component = getComponent(root);

    component.forEach(node => processedNodes.add(node));

    if (hasCycle(root)) {
      total_cycles++;

      hierarchies.push({
        root,
        tree: {},
        has_cycle: true
      });

      continue;
    }

    const depth = getDepth(root);

    total_trees++;

    if (
      depth > largestDepth ||
      (depth === largestDepth && root < largest_tree_root)
    ) {
      largestDepth = depth;
      largest_tree_root = root;
    }

    hierarchies.push({
      root,
      tree: {
        [root]: buildTree(root)
      },
      depth
    });
  }

  // Step 4: Pure Cycles (No Root Exists)
  for (const node of allNodes) {
    if (processedNodes.has(node)) continue;

    const component = getComponent(node);

    component.forEach(n => processedNodes.add(n));

    component.sort();

    total_cycles++;

    hierarchies.push({
      root: component[0],
      tree: {},
      has_cycle: true
    });
  }

  return {
    hierarchies,
    invalid_entries,
    duplicate_edges,
    summary: {
      total_trees,
      total_cycles,
      largest_tree_root
    }
  };
}

module.exports = {
  processHierarchy
};