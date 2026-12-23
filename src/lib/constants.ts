import type { SupportedLanguage, UserSettings } from '@/src/types/dsa';

export const DSA_TOPICS = [
  { name: 'Arrays', category: 'Linear', summary: 'Contiguous memory indexing, in-place mutation, prefix/suffix passes, and subarray scans.' },
  { name: 'Strings', category: 'Linear', summary: 'Character manipulation, pattern matching, palindromes, and frequency counting.' },
  { name: 'Hashing', category: 'Lookup', summary: 'Constant-time average lookups using hash maps and hash sets for membership or counting.' },
  { name: 'Two Pointers', category: 'Technique', summary: 'Coordinated indices moving toward or along an array to cut nested loops.' },
  { name: 'Sliding Window', category: 'Technique', summary: 'Dynamic or fixed-size contiguous windows maintaining aggregate invariants.' },
  { name: 'Binary Search', category: 'Search', summary: 'Logarithmic search over sorted arrays or monotonic answer spaces.' },
  { name: 'Sorting', category: 'Ordering', summary: 'Comparison and non-comparison ordering to unlock greedy or two-pointer passes.' },
  { name: 'Recursion', category: 'Paradigm', summary: 'Decomposing a problem into smaller self-similar subproblems with base cases.' },
  { name: 'Backtracking', category: 'Paradigm', summary: 'Exploring decision trees incrementally and pruning invalid branches early.' },
  { name: 'Linked Lists', category: 'Linear', summary: 'Pointer-linked nodes requiring careful rewiring, dummy heads, and fast/slow pointers.' },
  { name: 'Stacks', category: 'Linear', summary: 'LIFO structures and monotonic stacks for nested scopes and next-greater elements.' },
  { name: 'Queues', category: 'Linear', summary: 'FIFO and deque structures for level-order processing and sliding window extrema.' },
  { name: 'Trees', category: 'Hierarchical', summary: 'Acyclic rooted graphs solved via DFS traversals, BFS levels, and subtree aggregation.' },
  { name: 'Binary Search Trees', category: 'Hierarchical', summary: 'Ordered binary trees supporting logarithmic search, range queries, and inorder sorting.' },
  { name: 'Heaps', category: 'Hierarchical', summary: 'Priority queues for tracking running min/max, top-k elements, and scheduling.' },
  { name: 'Graphs', category: 'Network', summary: 'Vertices and edges modeling relationships, paths, cycles, and shortest routes.' },
  { name: 'BFS', category: 'Traversal', summary: 'Breadth-first exploration guaranteeing shortest paths in unweighted graphs.' },
  { name: 'DFS', category: 'Traversal', summary: 'Depth-first exploration for connectivity, cycle detection, and structural enumeration.' },
  { name: 'Dynamic Programming', category: 'Paradigm', summary: 'Memoizing or tabulating overlapping subproblems with optimal substructure.' },
  { name: 'Greedy Algorithms', category: 'Paradigm', summary: 'Making locally optimal choices supported by an exchange or matroid argument.' },
  { name: 'Tries', category: 'Hierarchical', summary: 'Prefix trees enabling efficient string prefix lookup, autocomplete, and bitwise XOR.' },
  { name: 'Bit Manipulation', category: 'Low-level', summary: 'Bitwise shifts, masks, and XOR invariants for compact O(1) space solutions.' },
  { name: 'Prefix Sum', category: 'Technique', summary: 'Cumulative totals enabling O(1) range sum queries and difference arrays.' },
  { name: 'Union Find', category: 'Network', summary: 'Disjoint-set forest with path compression for dynamic connectivity and Kruskal MST.' },
  { name: 'Topological Sorting', category: 'Network', summary: 'Linear ordering of DAG vertices respecting dependency directions.' },
] as const;

export const LANGUAGE_META: Record<
  SupportedLanguage,
  { label: string; monacoId: string; extension: string }
> = {
  python: { label: 'Python', monacoId: 'python', extension: 'py' },
  javascript: { label: 'JavaScript', monacoId: 'javascript', extension: 'js' },
  cpp: { label: 'C++', monacoId: 'cpp', extension: 'cpp' },
  java: { label: 'Java', monacoId: 'java', extension: 'java' },
};

export const DEFAULT_SETTINGS: UserSettings = {
  theme: 'system',
  defaultLanguage: 'python',
  editorFontSize: 13,
  runnerTimeoutMs: 3000,
  runnerMemoryMb: 128,
};

export const STARTER_SNIPPETS: Record<SupportedLanguage, string> = {
  python: `import sys

def solve():
    data = sys.stdin.read().strip()
    if not data:
        print("Ready")
        return
    print(data)

if __name__ == "__main__":
    solve()
`,
  javascript: `const fs = require("fs");

function solve() {
  const input = fs.readFileSync(0, "utf8").trim();
  if (!input) {
    console.log("Ready");
    return;
  }
  console.log(input);
}

solve();
`,
  cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string line;
    if (getline(cin, line) && !line.empty()) {
        cout << line << endl;
    } else {
        cout << "Ready" << endl;
    }
    return 0;
}
`,
  java: `import java.util.Scanner;

public class Solution {
    public static void main(String[] args) {
        Scanner sc = new Scanner(System.in);
        if (sc.hasNextLine()) {
            System.out.println(sc.nextLine());
        } else {
            System.out.println("Ready");
        }
    }
}
`,
};
