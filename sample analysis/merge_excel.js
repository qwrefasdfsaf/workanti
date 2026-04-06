const fs = require('fs');
const path = require('path');
const xlsx = require('xlsx');

function mergeExcels() {
    const sourceDir = path.join(__dirname, '샘플_사진들_영수증_엑셀파일', 'DemoExcel');
    const outputFile = path.join(__dirname, '통합_비용처리.xlsx');
    
    console.log(`소스 폴더 검색 중: ${sourceDir}`);
    
    if (!fs.existsSync(sourceDir)) {
        console.log("소스 폴더가 존재하지 않습니다.");
        return;
    }
    
    const files = fs.readdirSync(sourceDir).filter(f => f.endsWith('.xlsx'));
    
    if (files.length === 0) {
        console.log("엑셀 파일이 존재하지 않습니다.");
        return;
    }
    
    console.log(`발견된 엑셀 파일: ${files}`);
    
    let allData = [];
    
    files.forEach(file => {
        const filePath = path.join(sourceDir, file);
        try {
            const workbook = xlsx.readFile(filePath);
            const sheetName = workbook.SheetNames[0];
            const sheet = workbook.Sheets[sheetName];
            
            // Convert to JSON
            let data = xlsx.utils.sheet_to_json(sheet);
            
            // Add original filename
            data = data.map(row => {
                row['원본_파일명'] = file;
                return row;
            });
            
            allData = allData.concat(data);
            console.log(`- '${file}' 읽기 성공 (행: ${data.length})`);
        } catch (e) {
            console.log(`- '${file}' 읽기 실패: ${e.message}`);
        }
    });
    
    if (allData.length > 0) {
        const newWorkbook = xlsx.utils.book_new();
        const newSheet = xlsx.utils.json_to_sheet(allData);
        xlsx.utils.book_append_sheet(newWorkbook, newSheet, "통합결과");
        
        xlsx.writeFile(newWorkbook, outputFile);
        console.log(`\n최종적으로 병합 완료! 총 행 수: ${allData.length}`);
        console.log(`저장 경로: ${outputFile}`);
    } else {
        console.log("병합할 데이터가 없습니다.");
    }
}

mergeExcels();
