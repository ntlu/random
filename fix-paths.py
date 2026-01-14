import os
import re

out_dir = 'out'

def fix_paths():
    for root, dirs, files in os.walk(out_dir):
        depth = 0 if root == out_dir else len(os.path.relpath(root, out_dir).split(os.sep))
        rel_prefix = './' if depth == 0 else '../' * depth
        
        for file in files:
            file_path = os.path.join(root, file)
            
            # We ONLY fix paths in HTML files. 
            # Fixing them in JS/CSS files causes InvariantErrors in Next.js runtime.
            if file.endswith('.html'):
                with open(file_path, 'r', encoding='utf-8') as f:
                    content = f.read()
                
                # Replace root-relative paths with relative ones
                new_content = re.sub(r'([\'"=/(])/_next/', r'\1' + rel_prefix + '_next/', content)
                
                if content != new_content:
                    with open(file_path, 'w', encoding='utf-8') as f:
                        f.write(new_content)
                    print(f"Fixed paths in {file_path} (depth {depth}, using {rel_prefix})")
            
            # We explicitly skip JS and CSS files to avoid breaking Next.js runtime checks
            # elif file.endswith(('.js', '.css')):
            #     pass 

if __name__ == "__main__":
    if os.path.exists(out_dir):
        fix_paths()
    else:
        print(f"Directory {out_dir} not found.")
