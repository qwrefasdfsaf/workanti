import os
import pandas as pd

def merge_excels():
    source_dir = r"c:\workanti\sample analysis\샘플_사진들_영수증_엑셀파일\DemoExcel"
    output_file = r"c:\workanti\sample analysis\통합_비용처리.xlsx"
    
    print(f"소스 폴더 검색 중: {source_dir}")
    
    if not os.path.exists(source_dir):
        print("소스 폴더가 존재하지 않습니다.")
        return
        
    excel_files = [f for f in os.listdir(source_dir) if f.endswith('.xlsx')]
    
    if not excel_files:
        print("엑셀 파일이 존재하지 않습니다.")
        return
        
    print(f"발견된 엑셀 파일: {excel_files}")
    
    df_list = []
    for file in excel_files:
        file_path = os.path.join(source_dir, file)
        try:
            df = pd.read_excel(file_path)
            df['원본_파일명'] = file # 구분을 위해 원본 파일명 추가
            df_list.append(df)
            print(f"- '{file}' 읽기 성공 (행: {len(df)})")
        except Exception as e:
            print(f"- '{file}' 읽기 실패: {e}")
            
    if df_list:
        merged_df = pd.concat(df_list, ignore_index=True)
        merged_df.to_excel(output_file, index=False)
        print(f"\n최종적으로 병합 완료! 총 행 수: {len(merged_df)}")
        print(f"저장 경로: {output_file}")
    else:
        print("병합할 데이터가 없습니다.")

if __name__ == "__main__":
    merge_excels()
