#!/usr/bin/env python3
import os
import json
import re

def format_name(folder_name):
    # Create a nice human-readable name from the folder name
    # e.g. "copilot-MAI-Code-1-Flash-Medium" -> "Copilot - MAI Code 1 Flash Medium"
    # e.g. "antigravity-gemini3.5flash-medium" -> "Antigravity - Gemini 3.5 Flash Medium"
    parts = folder_name.split('-')
    if not parts:
        return folder_name
    
    brand = parts[0].capitalize()
    model_parts = parts[1:]
    
    # Capitalize parts for readability, keeping acronyms capital
    formatted_model_parts = []
    for p in model_parts:
        if p.upper() in ['MAI', 'GLM', 'GPT', 'UI', 'API', 'JSON', 'HTML', 'CSS']:
            formatted_model_parts.append(p.upper())
        elif re.match(r'^\d+(\.\d+)*$', p): # version numbers like 5.6 or 4.7
            formatted_model_parts.append(p)
        else:
            # Capitalize first letter, handle things like gemini3.5flash -> Gemini 3.5 Flash
            p_formatted = p
            # Insert space before numbers in words like gemini3.5flash
            p_formatted = re.sub(r'([a-zA-Z])(\d)', r'\1 \2', p_formatted)
            p_formatted = re.sub(r'(\d)([a-zA-Z])', r'\1 \2', p_formatted)
            # Capitalize words
            p_formatted = ' '.join(w.capitalize() for w in p_formatted.split())
            formatted_model_parts.append(p_formatted)
            
    model_name = " ".join(formatted_model_parts)
    return f"{brand} - {model_name}" if model_name else brand

def main():
    workspace_dir = os.path.dirname(os.path.abspath(__file__))
    json_path = os.path.join(workspace_dir, "benchmarks.json")
    
    # Load existing benchmarks if they exist
    existing_benchmarks = {}
    if os.path.exists(json_path):
        try:
            with open(json_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                # Convert to dict keyed by ID for easy lookup
                existing_benchmarks = {item['id']: item for item in data}
        except Exception as e:
            print(f"Warning: Could not read existing benchmarks.json: {e}")
            
    updated_benchmarks = []
    
    # Scan subdirectories
    for item in os.listdir(workspace_dir):
        item_path = os.path.join(workspace_dir, item)
        if os.path.isdir(item_path) and not item.startswith('.'):
            # Check if index.html exists inside this directory
            if os.path.exists(os.path.join(item_path, "index.html")):
                folder_id = item
                
                # Check if it already exists in the JSON, otherwise create new
                if folder_id in existing_benchmarks:
                    entry = existing_benchmarks[folder_id]
                    # Update name if it wasn't customized or is empty
                    if not entry.get('name'):
                        entry['name'] = format_name(folder_id)
                    updated_benchmarks.append(entry)
                else:
                    new_entry = {
                        "id": folder_id,
                        "name": format_name(folder_id),
                        "keyboard": { "status": "untested", "notes": "" },
                        "serial": { "status": "untested", "notes": "" },
                        "basicSpec": { "status": "untested", "notes": "" },
                        "memos": ""
                    }
                    updated_benchmarks.append(new_entry)
                    
    # Sort benchmarks by ID or name
    updated_benchmarks.sort(key=lambda x: x['id'])
    
    # Write back to JSON
    with open(json_path, 'w', encoding='utf-8') as f:
        json.dump(updated_benchmarks, f, indent=2, ensure_ascii=False)
        
    print(f"Successfully scanned workspace. Registered {len(updated_benchmarks)} game benchmarks in benchmarks.json.")

if __name__ == "__main__":
    main()
