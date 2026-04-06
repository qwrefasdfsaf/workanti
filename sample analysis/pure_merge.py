import zipfile
import xml.etree.ElementTree as ET
import os
import csv

def extract_xlsx(file_path):
    ns = {'main': 'http://schemas.openxmlformats.org/spreadsheetml/2006/main'}
    rows_data = []
    
    try:
        with zipfile.ZipFile(file_path, 'r') as z:
            strings = []
            if 'xl/sharedStrings.xml' in z.namelist():
                xml_content = z.read('xl/sharedStrings.xml')
                root = ET.fromstring(xml_content)
                for si in root.findall('main:si', ns):
                    t = si.find('main:t', ns)
                    if t is not None and t.text is not None:
                        strings.append(t.text)
                    else:
                        
                        # Sometimes text is nested in <r><t>
                        texts = []
                        for r in si.findall('main:r', ns):
                            rt = r.find('main:t', ns)
                            if rt is not None and rt.text:
                                texts.append(rt.text)
                        strings.append("".join(texts))
                        
            sheet_content = z.read('xl/worksheets/sheet1.xml')
            sheet = ET.fromstring(sheet_content)
            
            for row in sheet.find('main:sheetData', ns).findall('main:row', ns):
                row_cells = []
                for c in row.findall('main:c', ns):
                    v = c.find('main:v', ns)
                    val = v.text if v is not None else ""
                    
                    t_attr = c.get('t')
                    if t_attr == 's' and val.lstrip('-').isdigit():
                        idx = int(val)
                        if 0 <= idx < len(strings):
                            val = strings[idx]
                    row_cells.append(val)
                if any(row_cells):
                    rows_data.append(row_cells)
    except Exception as e:
        print(f"Error reading {file_path}: {e}")
        
    return rows_data

def main():
    source_dir = r"c:\workanti\sample analysis\샘플_사진들_영수증_엑셀파일\DemoExcel"
    out_file = r"c:\workanti\sample analysis\통합_비용처리.csv"

    print(f"폴더 검색 중: {source_dir}")
    if not os.path.exists(source_dir):
        print("폴더를 찾을 수 없습니다.")
        return

    all_data = []
    header = None
    
    for f in os.listdir(source_dir):
        if f.endswith('.xlsx') and not f.startswith('~$'):
            print(f"- '{f}' 읽는 중...")
            data = extract_xlsx(os.path.join(source_dir, f))
            if data:
                print(f"  성공: 행 {len(data)}개 추출")
                # 추출된 첫 엑셀의 첫줄을 헤더로 사용
                current_header = data[0]
                content = data[1:]
                
                if header is None:
                    header = current_header + ["원본_파일명"]
                    all_data.append(header)
                
                for r in content:
                    # 헤더 길이 맞추기
                    missing = max(0, len(header) - 1 - len(r))
                    r.extend([""] * missing)
                    r.append(f)
                    all_data.append(r)

    if len(all_data) > 1:
        with open(out_file, 'w', newline='', encoding='utf-8-sig') as cf:
            writer = csv.writer(cf)
            writer.writerows(all_data)
        print(f"\n최종 완료! 총 {len(all_data)-1}개의 데이터가 {out_file} 에 저장되었습니다.")
    else:
        print("결합할 데이터가 없습니다.")

if __name__ == "__main__":
    main()
